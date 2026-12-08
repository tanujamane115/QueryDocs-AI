
const {
  generateSummary,
  answerQuestion
} = require("../services/aiService");

const db = require("../config/db");

const MAX_TEXT_LENGTH = 30000;

function validateDocumentText(text) {
  return (
    typeof text === "string" &&
    text.trim().length > 0
  );
}

async function testGemini(req, res) {
  try {
    const { getGeminiClient } = require("../config/ai");
    const ai = await getGeminiClient();

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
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
    const { documentText, filename, totalPages } = req.body;

    if (!validateDocumentText(documentText)) {
      return res.status(400).json({
        success: false,
        message: "Document text is required."
      });
    }

    if (documentText.length > MAX_TEXT_LENGTH) {
      return res.status(413).json({
        success: false,
        message: "Document text exceeds the 30000 character MVP limit."
      });
    }

    const summary = await generateSummary(documentText);

    // Save successfully generated summary in MySQL
    const summaryText =
      typeof summary === "string"
        ? summary
        : JSON.stringify(summary);

    const [result] = await db.execute(
      `INSERT INTO summary_history
       (filename, total_pages, summary)
       VALUES (?, ?, ?)`,
      [
        typeof filename === "string" && filename.trim()
          ? filename.trim()
          : "Untitled PDF",
        Number.isInteger(Number(totalPages)) && Number(totalPages) >= 0
          ? Number(totalPages)
          : 0,
        summaryText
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
    const { documentText, question } = req.body;

    if (!validateDocumentText(documentText)) {
      return res.status(400).json({
        success: false,
        message: "Document text is required."
      });
    }

    if (documentText.length > MAX_TEXT_LENGTH) {
      return res.status(413).json({
        success: false,
        message: "Document text exceeds the 30000 character MVP limit."
      });
    }

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a question of 1–1000 characters."
      });
    }

    const answer = await answerQuestion(
      documentText,
      question.trim()
    );

    return res.json({
      success: true,
      message: "Answer generated successfully.",
      answer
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
