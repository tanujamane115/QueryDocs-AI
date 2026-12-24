const { QdrantClient } = require("@qdrant/js-client-rest");

let qdrantClient;

function getQdrantClient() {
  if (!qdrantClient) {
    const url = process.env.QDRANT_URL || "http://localhost:6333";
    const apiKey = process.env.QDRANT_API_KEY
      ? process.env.QDRANT_API_KEY.trim()
      : undefined;

    qdrantClient = new QdrantClient({
      url,
      ...(apiKey ? { apiKey } : {})
    });
  }

  return qdrantClient;
}

function getCollectionName() {
  return process.env.QDRANT_COLLECTION || "querydocs_chunks";
}

module.exports = {
  getQdrantClient,
  getCollectionName
};
