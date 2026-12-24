const { getGeminiClient } = require("../config/ai");

const DEFAULT_EMBEDDING_MODEL = "gemini-embedding-001";
const MAX_RETRIES = 3;
const BASE_RETRY_DELAY_MS = 800;

let cachedDimension = null;

function getEmbeddingModel() {
  return process.env.GEMINI_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
}

function isRetryableError(error) {
  const status = error?.status || error?.statusCode;
  const msg = String(error?.message || "").toLowerCase();

  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes("rate limit") ||
    msg.includes("quota") ||
    msg.includes("resource_exhausted") ||
    msg.includes("timeout") ||
    msg.includes("econnreset") ||
    msg.includes("unavailable")
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function validateVector(embedding) {
  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error("Gemini returned an empty or invalid embedding vector.");
  }

  for (let i = 0; i < embedding.length; i++) {
    if (typeof embedding[i] !== "number" || !Number.isFinite(embedding[i])) {
      throw new Error("Gemini returned non-finite values in embedding vector.");
    }
  }

  return embedding;
}

async function generateEmbedding(text, taskType = "RETRIEVAL_DOCUMENT") {
  if (!text || typeof text !== "string" || !text.trim()) {
    throw new Error("Text is required to generate an embedding.");
  }

  const ai = await getGeminiClient();
  const model = getEmbeddingModel();

  let lastError;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.embedContent({
        model,
        contents: text,
        config: {
          taskType
        }
      });

      const embedding = validateVector(response.embeddings?.[0]?.values);
      cachedDimension = embedding.length;
      return embedding;
    } catch (error) {
      lastError = error;

      if (attempt < MAX_RETRIES && isRetryableError(error)) {
        const delay = BASE_RETRY_DELAY_MS * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
        await sleep(delay);
        continue;
      }
      break;
    }
  }

  const status = lastError?.status || lastError?.statusCode;
  if (status === 429) {
    throw new Error("Gemini embedding rate limit or quota exceeded. Please try again shortly.");
  }

  throw new Error(lastError?.message || "Failed to generate embedding from Gemini.");
}

async function generateQueryEmbedding(question) {
  return generateEmbedding(question, "RETRIEVAL_QUERY");
}

async function generateEmbeddings(texts, options = {}) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  const {
    concurrency = 3,
    taskType = "RETRIEVAL_DOCUMENT"
  } = options;

  const results = new Array(texts.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < texts.length) {
      const current = nextIndex++;
      results[current] = await generateEmbedding(texts[current], taskType);
    }
  }

  const workerCount = Math.min(Math.max(1, concurrency), texts.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  return results;
}

async function getEmbeddingDimension() {
  if (cachedDimension) {
    return cachedDimension;
  }

  const vector = await generateQueryEmbedding("dimension verification");
  return vector.length;
}

module.exports = {
  getEmbeddingModel,
  generateEmbedding,
  generateQueryEmbedding,
  generateEmbeddings,
  getEmbeddingDimension
};
