
const { GoogleGenAI } = require("@google/genai");

const MODEL_NAME = "gemini-embedding-001";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

async function generateEmbedding(text, taskType = "RETRIEVAL_DOCUMENT") {
    if (!text || typeof text !== "string" || !text.trim()) {
        throw new Error("Text is required to generate an embedding");
    }

    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing from backend .env");
    }

    const response = await ai.models.embedContent({
        model: MODEL_NAME,
        contents: text,
        config: {
            taskType
        }
    });

    const embedding = response.embeddings?.[0]?.values;

    if (!embedding || !embedding.length) {
        throw new Error("Gemini did not return an embedding");
    }

    return embedding;
}

async function generateEmbeddings(texts) {
    if (!Array.isArray(texts) || texts.length === 0) {
        return [];
    }

    const embeddings = [];

    for (const text of texts) {
        const vector = await generateEmbedding(text, "RETRIEVAL_DOCUMENT");
        embeddings.push(vector);
    }

    return embeddings;
}

module.exports = {
    generateEmbedding,
    generateEmbeddings
};
