const { PDFParse } = require("pdf-parse");

function cleanExtractedText(rawText) {
  if (typeof rawText !== "string") return "";

  return rawText
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractTextFromPDF(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error("Invalid or empty PDF buffer.");
  }

  const parser = new PDFParse({
    data: buffer
  });

  try {
    const result = await parser.getText();
    const cleanedText = cleanExtractedText(result.text || "");

    if (!cleanedText) {
      throw new Error("No readable text found in PDF. Scanned PDFs without OCR are not supported.");
    }

    const pages = Array.isArray(result.pages)
      ? result.pages
          .map((page, index) => ({
            pageNumber: Number.isInteger(page.num) ? page.num : index + 1,
            text: cleanExtractedText(page.text || "")
          }))
          .filter((page) => page.text.length > 0)
      : [];

    return {
      text: cleanedText,
      totalPages: Number.isInteger(result.total) ? result.total : pages.length || 0,
      pages
    };
  } finally {
    await parser.destroy();
  }
}

module.exports = {
  extractTextFromPDF,
  cleanExtractedText
};
