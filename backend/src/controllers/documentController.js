
const { extractTextFromPDF } = require("../services/pdfService");
const db = require("../config/db");
const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");

// Upload and save PDF
async function uploadDocument(req, res) {
  let savedFilePath = null;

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

    const result = await extractTextFromPDF(req.file.buffer);
    const storedFilename = `${randomUUID()}.pdf`;
    const uploadsDirectory = path.resolve(__dirname, "../../uploads");

    await fs.mkdir(uploadsDirectory, { recursive: true });

    savedFilePath = path.join(uploadsDirectory, storedFilename);
    await fs.writeFile(savedFilePath, req.file.buffer);

    const relativeFilePath = path.posix.join("uploads", storedFilename);

    const [insertResult] = await db.execute(
      `INSERT INTO documents
       (filename, file_path, file_size_bytes, total_pages, status)
       VALUES (?, ?, ?, ?, ?)`,
      [
        req.file.originalname,
        relativeFilePath,
        req.file.size,
        result.totalPages,
        "Processing"
      ]
    );

    return res.status(200).json({
      success: true,
      message: "PDF uploaded and saved successfully.",
      document: {
        id: insertResult.insertId,
        filename: req.file.originalname,
        totalPages: result.totalPages,
        fileSizeBytes: req.file.size,
        fileSizeMB: Number((req.file.size / (1024 * 1024)).toFixed(2)),
        textLength: result.text.length,
        extractedText: result.text
      }
    });
  } catch (error) {
    if (savedFilePath) {
      await fs.unlink(savedFilePath).catch(() => {});
    }

    console.error("Document processing error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to process PDF."
    });
  }
}

// Get all uploaded documents
async function getDocuments(req, res) {
  try {
    const [documents] = await db.execute(`
      SELECT
        id,
        filename,
        file_size_bytes,
        total_pages,
        status,
        created_at
      FROM documents
      ORDER BY created_at DESC
    `);

    return res.json({
      success: true,
      documents
    });
  } catch (error) {
    console.error("Get documents error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch documents."
    });
  }
}

// Delete document and its saved PDF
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
      "SELECT file_path FROM documents WHERE id = ?",
      [documentId]
    );

    if (documents.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Document not found."
      });
    }

    const uploadsDirectory = path.resolve(__dirname, "../../uploads");
    const filePath = path.resolve(
      __dirname,
      "../../",
      documents[0].file_path
    );

    if (!filePath.startsWith(uploadsDirectory + path.sep)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document file path."
      });
    }

    await fs.unlink(filePath).catch(error => {
      if (error.code !== "ENOENT") throw error;
    });

    await db.execute(
      "DELETE FROM documents WHERE id = ?",
      [documentId]
    );

    return res.json({
      success: true,
      message: "Document deleted successfully."
    });
  } catch (error) {
    console.error("Delete document error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete document."
    });
  }
}

// Shared function for preview and download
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
      "SELECT filename, file_path FROM documents WHERE id = ?",
      [documentId]
    );

    if (documents.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Document not found."
      });
    }

    const uploadsDirectory = path.resolve(__dirname, "../../uploads");
    const filePath = path.resolve(
      __dirname,
      "../../",
      documents[0].file_path
    );

    if (!filePath.startsWith(uploadsDirectory + path.sep)) {
      return res.status(400).json({
        success: false,
        message: "Invalid document file path."
      });
    }

    const filename = path.basename(documents[0].filename);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename*=UTF-8''${encodeURIComponent(filename)}`
    );

    res.sendFile(filePath, error => {
      if (error && !res.headersSent) {
        res.status(404).json({
          success: false,
          message: "PDF file is unavailable."
        });
      }
    });
  } catch (error) {
    console.error("Document file error:", error);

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
  getDocuments,
  deleteDocument,
  previewDocument,
  downloadDocument
};
