
const { getGeminiClient } = require("../config/ai");

const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

async function generateSummary(documentText) {
  const ai = await getGeminiClient();

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `
You are an AI document assistant.

Summarize the following document.

Requirements:
1. Give a clear overview.
2. Identify important key points.
3. Explain important concepts.
4. Mention important dates or figures.
5. Do not invent information.
6. Use only information from the document.

DOCUMENT:
${documentText}
`
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty summary.");
  }

  return response.text;
}

async function answerQuestion(documentText, question) {
  const ai = await getGeminiClient();

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `
You are an AI document assistant.

Answer the user's question using ONLY the document below.

Rules:
1. Do not invent facts.
2. If the answer is not present, clearly say:
   "The answer is not available in the provided document."
3. Keep the answer clear and relevant.

DOCUMENT:
${documentText}

QUESTION:
${question}
`
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty answer.");
  }

  return response.text;
}

module.exports = {
  generateSummary,
  answerQuestion
};
