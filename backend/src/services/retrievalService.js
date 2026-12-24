const { generateQueryEmbedding } = require("./embeddingService");
const { searchSimilarChunks } = require("./vectorService");

const DEFAULT_TOP_K = Number(process.env.RAG_TOP_K) || 5;
const DEFAULT_SCORE_THRESHOLD =
  process.env.RAG_SCORE_THRESHOLD !== undefined && process.env.RAG_SCORE_THRESHOLD !== ""
    ? Number(process.env.RAG_SCORE_THRESHOLD)
    : 0.5;
const DEFAULT_MAX_CONTEXT_CHARS = 16000;

function computeWordOverlapRatio(textA, textB) {
  const wordsA = new Set(textA.toLowerCase().split(/\s+/).filter(Boolean));
  const wordsB = new Set(textB.toLowerCase().split(/\s+/).filter(Boolean));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;

  let intersection = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) intersection++;
  }

  return intersection / Math.min(wordsA.size, wordsB.size);
}

function deduplicateChunks(sortedChunks) {
  const selected = [];

  for (const chunk of sortedChunks) {
    if (!chunk.content || !chunk.content.trim()) continue;

    const isDuplicate = selected.some((existing) => {
      if (existing.content.trim() === chunk.content.trim()) return true;
      return computeWordOverlapRatio(existing.content, chunk.content) > 0.85;
    });

    if (!isDuplicate) {
      selected.push(chunk);
    }
  }

  return selected;
}

async function retrieveRelevantChunks({
  question,
  documentId,
  userId,
  topK = DEFAULT_TOP_K,
  scoreThreshold = DEFAULT_SCORE_THRESHOLD,
  maxContextChars = DEFAULT_MAX_CONTEXT_CHARS
}) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("Question is required for retrieval.");
  }

  const parsedDocId = Number(documentId);
  const parsedUserId = Number(userId);
  if (!Number.isInteger(parsedDocId) || parsedDocId <= 0) {
    throw new Error("Valid documentId is required for retrieval.");
  }
  if (!Number.isInteger(parsedUserId) || parsedUserId <= 0) {
    throw new Error("Valid userId is required for retrieval.");
  }

  const k = Number.isInteger(Number(topK)) && Number(topK) > 0 ? Number(topK) : DEFAULT_TOP_K;
  const threshold = Number.isFinite(Number(scoreThreshold))
    ? Number(scoreThreshold)
    : DEFAULT_SCORE_THRESHOLD;

  const queryVector = await generateQueryEmbedding(question.trim());

  const rawHits = await searchSimilarChunks({
    queryVector,
    documentId: parsedDocId,
    userId: parsedUserId,
    topK: k,
    scoreThreshold: threshold
  });

  if (!rawHits || rawHits.length === 0) {
    return {
      chunks: [],
      totalRetrieved: 0
    };
  }

  const sorted = [...rawHits].sort((a, b) => b.score - a.score);
  const uniqueChunks = deduplicateChunks(sorted);

  const budgeted = [];
  let charCount = 0;

  for (const chunk of uniqueChunks) {
    if (budgeted.length > 0 && charCount + chunk.content.length > maxContextChars) {
      break;
    }

    budgeted.push({
      sourceId: budgeted.length + 1,
      documentId: chunk.documentId,
      filename: chunk.filename,
      chunkIndex: chunk.chunkIndex,
      pageNumber: chunk.pageNumber ?? null,
      pageRange: chunk.pageRange ?? null,
      content: chunk.content,
      similarityScore: Number(chunk.score.toFixed(4))
    });

    charCount += chunk.content.length;
  }

  return {
    chunks: budgeted,
    totalRetrieved: budgeted.length
  };
}

module.exports = {
  retrieveRelevantChunks,
  DEFAULT_TOP_K,
  DEFAULT_SCORE_THRESHOLD
};
