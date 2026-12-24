const fs = require("fs/promises");
const path = require("path");
const db = require("../config/db");
const { extractTextFromPDF } = require("../services/pdfService");
const { retrieveRelevantChunks } = require("../services/retrievalService");
const {
  generateScalableSummary,
  answerQuestionWithRAG
} = require("../services/aiService");

const UPLOADS_DIR = path.resolve(__dirname, "../../uploads");

function validateDocumentText(text) {
  return typeof text === "string" && text.trim().length > 0;
}

async function testGemini(req, res) {
  try {
    const { getGeminiClient } = require("../config/ai");
    const ai = await getGeminiClient();

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: "Reply with exactly: Gemini connection successful"
    });

    return res.json({
      success: true,
      message: "Gemini API connected successfully.",
      response: response.text
    });
  } catch (error) {
    console.error("Gemini test error:", error.message);

    return res.status(502).json({
      success: false,
      message: error.message || "Gemini connection failed."
    });
  }
}

async function summarizeDocument(req, res) {
  try {
    const { documentId, documentText, filename, totalPages } = req.body;
    const userId = req.user.id;

    let textToSummarize = documentText;
    let resolvedFilename =
      typeof filename === "string" && filename.trim()
        ? filename.trim()
        : "Untitled PDF";
    let resolvedPages =
      Number.isInteger(Number(totalPages)) && Number(totalPages) >= 0
        ? Number(totalPages)
        : 0;
    let resolvedDocId = null;

    if (documentId !== undefined && documentId !== null) {
      const parsedId = Number(documentId);
      if (!Number.isInteger(parsedId) || parsedId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid documentId."
        });
      }

      const [docs] = await db.execute(
        "SELECT id, filename, file_path, total_pages, user_id FROM documents WHERE id = ?",
        [parsedId]
      );

      if (docs.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Document not found."
        });
      }

      const doc = docs[0];
      if (doc.user_id !== userId) {
        return res.status(403).json({
          success: false,
          message: "You do not have permission to summarize this document."
        });
      }

      resolvedDocId = doc.id;
      resolvedFilename = doc.filename;
      resolvedPages = doc.total_pages || resolvedPages;

      if (!validateDocumentText(textToSummarize)) {
        const filePath = path.resolve(__dirname, "../../", doc.file_path);
        if (!filePath.startsWith(UPLOADS_DIR + path.sep)) {
          return res.status(400).json({
            success: false,
            message: "Invalid document file path."
          });
        }
        const buffer = await fs.readFile(filePath);
        const extracted = await extractTextFromPDF(buffer);
        textToSummarize = extracted.text;
      }
    }

    if (!validateDocumentText(textToSummarize)) {
      return res.status(400).json({
        success: false,
        message: "Document text or documentId is required."
      });
    }

    const summary = await generateScalableSummary(textToSummarize);

    const summaryText =
      typeof summary === "string"
        ? summary
        : JSON.stringify(summary);

    const [result] = await db.execute(
      `INSERT INTO summary_history
       (filename, total_pages, summary, user_id, document_id)
       VALUES (?, ?, ?, ?, ?)`,
      [
        resolvedFilename,
        resolvedPages,
        summaryText,
        userId,
        resolvedDocId
      ]
    );

    return res.json({
      success: true,
      message: "Document summarized and saved successfully.",
      summary,
      historyId: result.insertId
    });
  } catch (error) {
    console.error("Summary error:", error.message);

    return res.status(502).json({
      success: false,
      message: error.message || "Summary generation or saving failed."
    });
  }
}

async function askDocumentQuestion(req, res) {
  try {
    const { documentId, question, topK } = req.body;
    const userId = req.user.id;

    const parsedDocId = Number(documentId);
    if (!Number.isInteger(parsedDocId) || parsedDocId <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid documentId is required."
      });
    }

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.trim().length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a question of 1–1000 characters."
      });
    }

    const [documents] = await db.execute(
      `SELECT id, filename, user_id, indexing_status, chunk_count
       FROM documents
       WHERE id = ?`,
      [parsedDocId]
    );

    if (documents.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Document not found."
      });
    }

    const doc = documents[0];
    if (doc.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to query this document."
      });
    }

    if (doc.indexing_status !== "Completed") {
      return res.status(409).json({
        success: false,
        message: `Document indexing status is "${doc.indexing_status}". Please wait for indexing to complete or reindex the document.`
      });
    }

    const retrieval = await retrieveRelevantChunks({
      question: question.trim(),
      documentId: doc.id,
      userId,
      topK
    });

    const ragResult = await answerQuestionWithRAG({
      question: question.trim(),
      retrievedChunks: retrieval.chunks
    });

    return res.json({
      success: true,
      answer: ragResult.answer,
      sources: ragResult.sources,
      retrievedChunks: retrieval.totalRetrieved
    });
  } catch (error) {
    console.error("Question error:", error.message);

    return res.status(502).json({
      success: false,
      message: error.message || "Question answering failed."
    });
  }
}

module.exports = {
  testGemini,
  summarizeDocument,
  askDocumentQuestion
};
