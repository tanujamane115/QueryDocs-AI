const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");

const db = require("../config/db");
const { extractTextFromPDF } = require("../services/pdfService");
const { chunkDocument } = require("../services/chunkService");
const {
  generateEmbeddings,
  getEmbeddingModel
} = require("../services/embeddingService");
const {
  upsertDocumentChunks,
  deleteDocumentVectors
} = require("../services/vectorService");

const UPLOADS_DIR = path.resolve(__dirname, "../../uploads");

function resolveDocumentPath(relativeFilePath) {
  const filePath = path.resolve(__dirname, "../../", relativeFilePath);
  if (!filePath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error("Invalid document file path.");
  }
  return filePath;
}

async function indexDocumentContent({ documentId, userId, filename, extracted }) {
  const embeddingModel = getEmbeddingModel();

  await db.execute(
    `UPDATE documents
     SET status = 'Processing',
         indexing_status = 'Processing',
         indexing_error = NULL
     WHERE id = ? AND user_id = ?`,
    [documentId, userId]
  );

  try {
    const chunks = chunkDocument({
      text: extracted.text,
      pages: extracted.pages,
      documentId,
      userId,
      filename
    });

    if (chunks.length === 0) {
      throw new Error("No indexable text chunks could be generated from this PDF.");
    }

    const texts = chunks.map((chunk) => chunk.content);
    const embeddings = await generateEmbeddings(texts);

    await upsertDocumentChunks({
      documentId,
      userId,
      filename,
      chunks,
      embeddings,
      embeddingModel
    });

    await db.execute(
      `UPDATE documents
       SET status = 'Completed',
           indexing_status = 'Completed',
           chunk_count = ?,
           indexed_at = NOW(),
           embedding_model = ?,
           indexing_error = NULL
       WHERE id = ? AND user_id = ?`,
      [chunks.length, embeddingModel, documentId, userId]
    );

    return {
      chunkCount: chunks.length,
      embeddingModel,
      indexingStatus: "Completed"
    };
  } catch (error) {
    const safeMessage = (error.message || "Indexing failed.").slice(0, 1000);

    await db.execute(
      `UPDATE documents
       SET status = 'Failed',
           indexing_status = 'Failed',
           indexing_error = ?
       WHERE id = ? AND user_id = ?`,
      [safeMessage, documentId, userId]
    ).catch(() => {});

    throw error;
  }
}

// Upload, save PDF, extract text, chunk, embed, and index in Qdrant
async function uploadDocument(req, res) {
  let savedFilePath = null;
  let insertedDocumentId = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF document."
      });
    }

    const pdfSignature = req.file.buffer.subarray(0, 5).toString();
    if (pdfSignature !== "%PDF-") {
      return res.status(400).json({
        success: false,
        message: "Invalid PDF file."
      });
    }

    const extracted = await extractTextFromPDF(req.file.buffer);
    const storedFilename = `${randomUUID()}.pdf`;

    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    savedFilePath = path.join(UPLOADS_DIR, storedFilename);
    await fs.writeFile(savedFilePath, req.file.buffer);

    const relativeFilePath = path.posix.join("uploads", storedFilename);
    const userId = req.user.id;

    const [insertResult] = await db.execute(
      `INSERT INTO documents
       (filename, file_path, file_size_bytes, total_pages, status, indexing_status, user_id)
       VALUES (?, ?, ?, ?, 'Processing', 'Processing', ?)`,
      [
        req.file.originalname,
        relativeFilePath,
        req.file.size,
        extracted.totalPages,
        userId
      ]
    );

    insertedDocumentId = insertResult.insertId;

    let indexingResult;
    try {
      indexingResult = await indexDocumentContent({
        documentId: insertedDocumentId,
        userId,
        filename: req.file.originalname,
        extracted
      });
    } catch (indexError) {
      return res.status(502).json({
        success: false,
        message: `PDF was saved, but vector indexing failed: ${indexError.message}`,
        document: {
          id: insertedDocumentId,
          filename: req.file.originalname,
          totalPages: extracted.totalPages,
          fileSizeBytes: req.file.size,
          fileSizeMB: Number((req.file.size / (1024 * 1024)).toFixed(2)),
          textLength: extracted.text.length,
          extractedText: extracted.text,
          indexingStatus: "Failed",
          chunkCount: 0
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: "PDF uploaded and indexed successfully.",
      document: {
        id: insertedDocumentId,
        filename: req.file.originalname,
        totalPages: extracted.totalPages,
        fileSizeBytes: req.file.size,
        fileSizeMB: Number((req.file.size / (1024 * 1024)).toFixed(2)),
        textLength: extracted.text.length,
        extractedText: extracted.text,
        indexingStatus: indexingResult.indexingStatus,
        chunkCount: indexingResult.chunkCount,
        embeddingModel: indexingResult.embeddingModel
      }
    });
  } catch (error) {
    // Only clean up file if DB record was never created
    if (savedFilePath && !insertedDocumentId) {
      await fs.unlink(savedFilePath).catch(() => {});
    }

    console.error("Document processing error:", error.message);

    return res.status(400).json({
      success: false,
      message: error.message || "Failed to process PDF."
    });
  }
}

// Reindex an existing uploaded PDF without re-uploading
async function reindexDocument(req, res) {
  try {
    const documentId = Number(req.params.id);
    if (!Number.isInteger(documentId) || documentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID."
      });
    }

    const [documents] = await db.execute(
      `SELECT id, filename, file_path, user_id, total_pages
       FROM documents
       WHERE id = ?`,
      [documentId]
    );

    if (documents.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Document not found."
      });
    }

    const doc = documents[0];
    if (doc.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to reindex this document."
      });
    }

    const filePath = resolveDocumentPath(doc.file_path);
    const buffer = await fs.readFile(filePath);
    const extracted = await extractTextFromPDF(buffer);

    const result = await indexDocumentContent({
      documentId: doc.id,
      userId: req.user.id,
      filename: doc.filename,
      extracted
    });

    return res.json({
      success: true,
      message: "Document reindexed successfully.",
      document: {
        id: doc.id,
        filename: doc.filename,
        totalPages: extracted.totalPages || doc.total_pages,
        indexingStatus: result.indexingStatus,
        chunkCount: result.chunkCount,
        embeddingModel: result.embeddingModel
      }
    });
  } catch (error) {
    console.error("Reindex document error:", error.message);

    const status = error.code === "ENOENT" ? 404 : 502;
    return res.status(status).json({
      success: false,
      message:
        error.code === "ENOENT"
          ? "Original PDF file is missing from storage."
          : error.message || "Failed to reindex document."
    });
  }
}

// Get all uploaded documents for the authenticated user
async function getDocuments(req, res) {
  try {
    const [documents] = await db.execute(
      `SELECT
        id,
        filename,
        file_size_bytes,
        total_pages,
        status,
        indexing_status,
        chunk_count,
        indexed_at,
        embedding_model,
        indexing_error,
        created_at
      FROM documents
      WHERE user_id = ?
      ORDER BY created_at DESC`,
      [req.user.id]
    );

    return res.json({
      success: true,
      documents
    });
  } catch (error) {
    console.error("Get documents error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch documents."
    });
  }
}

// Delete document, its vectors in Qdrant, and its saved PDF
async function deleteDocument(req, res) {
  try {
    const documentId = Number(req.params.id);

    if (!Number.isInteger(documentId) || documentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID."
      });
    }

    const [documents] = await db.execute(
      "SELECT file_path, user_id FROM documents WHERE id = ?",
      [documentId]
    );

    if (documents.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Document not found."
      });
    }

    if (documents[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to delete this document."
      });
    }

    // Remove associated vectors from Qdrant first
    await deleteDocumentVectors(documentId, req.user.id);

    const filePath = resolveDocumentPath(documents[0].file_path);

    await fs.unlink(filePath).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });

    await db.execute(
      "DELETE FROM documents WHERE id = ? AND user_id = ?",
      [documentId, req.user.id]
    );

    return res.json({
      success: true,
      message: "Document and associated vectors deleted successfully."
    });
  } catch (error) {
    console.error("Delete document error:", error.message);

    return res.status(500).json({
      success: false,
      message: error.message || "Unable to delete document."
    });
  }
}

// Shared function for preview and download (enforces ownership)
async function sendDocumentFile(req, res, disposition) {
  try {
    const documentId = Number(req.params.id);

    if (!Number.isInteger(documentId) || documentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid document ID."
      });
    }

    const [documents] = await db.execute(
      "SELECT filename, file_path, user_id FROM documents WHERE id = ?",
      [documentId]
    );

    if (documents.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Document not found."
      });
    }

    if (documents[0].user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this document."
      });
    }

    const filePath = resolveDocumentPath(documents[0].file_path);
    const filename = path.basename(documents[0].filename);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename*=UTF-8''${encodeURIComponent(filename)}`
    );

    res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        res.status(404).json({
          success: false,
          message: "PDF file is unavailable."
        });
      }
    });
  } catch (error) {
    console.error("Document file error:", error.message);

    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: "Unable to access document."
      });
    }
  }
}

async function previewDocument(req, res) {
  return sendDocumentFile(req, res, "inline");
}

async function downloadDocument(req, res) {
  return sendDocumentFile(req, res, "attachment");
}

module.exports = {
  uploadDocument,
  reindexDocument,
  getDocuments,
  deleteDocument,
  previewDocument,
  downloadDocument
};
