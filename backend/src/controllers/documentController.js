
const { extractTextFromPDF } = require("../services/pdfService");

async function uploadDocument(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF document."
      });
    }

    // Verify that the uploaded file starts with a PDF signature.
    const pdfSignature = req.file.buffer
      .subarray(0, 5)
      .toString();

    if (pdfSignature !== "%PDF-") {
      return res.status(400).json({
        success: false,
        message: "Invalid PDF file."
      });
    }

    const result = await extractTextFromPDF(req.file.buffer);

    return res.status(200).json({
      success: true,
      message: "PDF uploaded and text extracted successfully.",
      document: {
        filename: req.file.originalname,
        totalPages: result.totalPages,
        textLength: result.text.length,
        extractedText: result.text
      }
    });

  } catch (error) {
    console.error("Document processing error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to process PDF."
    });
  }
}

module.exports = { uploadDocument };
