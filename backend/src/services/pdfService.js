
const { PDFParse } = require("pdf-parse");

async function extractTextFromPDF(buffer) {
  const parser = new PDFParse({
    data: buffer
  });

  try {
    const result = await parser.getText();

    if (!result.text || !result.text.trim()) {
      throw new Error("No readable text found in PDF.");
    }

    return {
      text: result.text.trim(),
      totalPages: result.total
    };
  } finally {
    await parser.destroy();
  }
}

module.exports = {
  extractTextFromPDF
};
