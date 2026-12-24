const { createHash } = require("crypto");
const { getQdrantClient, getCollectionName } = require("../config/vectorDb");

/**
 * Generates a deterministic UUID from documentId and chunkIndex
 * so retries and reindexing overwrite the same point idempotently.
 */
function createPointId(documentId, chunkIndex) {
  const hash = createHash("sha256")
    .update(`querydocs:${documentId}:${chunkIndex}`)
    .digest("hex");

  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `8${hash.slice(17, 20)}`,
    hash.slice(20, 32)
  ].join("-");
}

function wrapQdrantError(error, fallbackMessage) {
  const msg = String(error?.message || "");
  if (
    msg.includes("ECONNREFUSED") ||
    msg.includes("fetch failed") ||
    msg.includes("ENOTFOUND") ||
    msg.includes("ECONNRESET")
  ) {
    return new Error(
      "Vector database (Qdrant) is unavailable. Ensure Qdrant is running and QDRANT_URL is configured."
    );
  }
  return error instanceof Error ? error : new Error(fallbackMessage);
}

async function initializeCollection(expectedDimension) {
  if (!Number.isInteger(expectedDimension) || expectedDimension <= 0) {
    throw new Error("A valid positive embedding dimension is required to initialize Qdrant.");
  }

  const client = getQdrantClient();
  const collectionName = getCollectionName();

  try {
    const collections = await client.getCollections();
    const exists = collections.collections?.some((c) => c.name === collectionName);

    if (exists) {
      const info = await client.getCollection(collectionName);
      const vectorParams = info.config?.params?.vectors;
      const existingSize =
        typeof vectorParams?.size === "number"
          ? vectorParams.size
          : undefined;

      if (existingSize && existingSize !== expectedDimension) {
        throw new Error(
          `Qdrant collection "${collectionName}" has vector dimension ${existingSize}, ` +
          `but the current embedding model produces ${expectedDimension}-dimensional vectors. ` +
          `Please migrate or recreate the collection manually before indexing.`
        );
      }

      return { collectionName, dimension: existingSize || expectedDimension, created: false };
    }

    await client.createCollection(collectionName, {
      vectors: {
        size: expectedDimension,
        distance: "Cosine"
      }
    });

    await client.createPayloadIndex(collectionName, {
      field_name: "documentId",
      field_schema: "integer",
      wait: true
    });

    await client.createPayloadIndex(collectionName, {
      field_name: "userId",
      field_schema: "integer",
      wait: true
    });

    await client.createPayloadIndex(collectionName, {
      field_name: "chunkIndex",
      field_schema: "integer",
      wait: true
    });

    return { collectionName, dimension: expectedDimension, created: true };
  } catch (error) {
    throw wrapQdrantError(error, "Failed to initialize Qdrant collection.");
  }
}

async function checkCollectionHealth() {
  const client = getQdrantClient();
  const collectionName = getCollectionName();

  try {
    const collections = await client.getCollections();
    const exists = collections.collections?.some((c) => c.name === collectionName);

    if (!exists) {
      return {
        connected: true,
        collectionExists: false,
        collectionName,
        pointsCount: 0
      };
    }

    const info = await client.getCollection(collectionName);
    return {
      connected: true,
      collectionExists: true,
      collectionName,
      pointsCount: info.points_count || 0,
      vectorSize: info.config?.params?.vectors?.size || null
    };
  } catch (error) {
    throw wrapQdrantError(error, "Unable to reach Qdrant.");
  }
}

async function upsertDocumentChunks({
  documentId,
  userId,
  filename,
  chunks,
  embeddings,
  embeddingModel
}) {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new Error("No chunks provided for vector indexing.");
  }
  if (!Array.isArray(embeddings) || embeddings.length !== chunks.length) {
    throw new Error("Chunks and embeddings count mismatch.");
  }

  const dimension = embeddings[0].length;
  await initializeCollection(dimension);

  const client = getQdrantClient();
  const collectionName = getCollectionName();

  // Remove any stale vectors for this document before upserting (safe for reindexing when chunk count shrinks)
  await deleteDocumentVectors(documentId, userId);

  const points = chunks.map((chunk, idx) => ({
    id: createPointId(documentId, chunk.chunkIndex),
    vector: embeddings[idx],
    payload: {
      documentId: Number(documentId),
      userId: Number(userId),
      filename: filename || chunk.filename,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      wordCount: chunk.wordCount,
      pageNumber: chunk.pageNumber ?? null,
      pageRange: chunk.pageRange ?? null,
      embeddingModel
    }
  }));

  const BATCH_SIZE = 100;
  try {
    for (let i = 0; i < points.length; i += BATCH_SIZE) {
      const batch = points.slice(i, i + BATCH_SIZE);
      await client.upsert(collectionName, {
        wait: true,
        points: batch
      });
    }

    return {
      insertedCount: points.length,
      collectionName
    };
  } catch (error) {
    throw wrapQdrantError(error, "Failed to store document vectors in Qdrant.");
  }
}

async function searchSimilarChunks({
  queryVector,
  documentId,
  userId,
  topK = 5,
  scoreThreshold = 0.5
}) {
  if (!Array.isArray(queryVector) || queryVector.length === 0) {
    throw new Error("Invalid query vector.");
  }

  const client = getQdrantClient();
  const collectionName = getCollectionName();

  try {
    const collections = await client.getCollections();
    const exists = collections.collections?.some((c) => c.name === collectionName);
    if (!exists) {
      return [];
    }

    const info = await client.getCollection(collectionName);
    const existingSize = info.config?.params?.vectors?.size;
    if (existingSize && existingSize !== queryVector.length) {
      throw new Error(
        `Vector dimension mismatch: collection expects ${existingSize}, query embedding is ${queryVector.length}.`
      );
    }

    const results = await client.search(collectionName, {
      vector: queryVector,
      limit: topK,
      score_threshold: scoreThreshold,
      with_payload: true,
      filter: {
        must: [
          {
            key: "documentId",
            match: { value: Number(documentId) }
          },
          {
            key: "userId",
            match: { value: Number(userId) }
          }
        ]
      }
    });

    return results.map((hit) => ({
      id: hit.id,
      score: Number(hit.score || 0),
      documentId: hit.payload?.documentId,
      userId: hit.payload?.userId,
      filename: hit.payload?.filename || "document.pdf",
      chunkIndex: hit.payload?.chunkIndex ?? 0,
      pageNumber: hit.payload?.pageNumber ?? null,
      pageRange: hit.payload?.pageRange ?? null,
      content: hit.payload?.content || ""
    }));
  } catch (error) {
    throw wrapQdrantError(error, "Vector similarity search failed.");
  }
}

async function deleteDocumentVectors(documentId, userId = null) {
  const client = getQdrantClient();
  const collectionName = getCollectionName();

  try {
    const collections = await client.getCollections();
    const exists = collections.collections?.some((c) => c.name === collectionName);
    if (!exists) {
      return { deleted: false, reason: "Collection does not exist" };
    }

    const must = [
      {
        key: "documentId",
        match: { value: Number(documentId) }
      }
    ];

    if (userId !== null && userId !== undefined) {
      must.push({
        key: "userId",
        match: { value: Number(userId) }
      });
    }

    await client.delete(collectionName, {
      wait: true,
      filter: { must }
    });

    return { deleted: true };
  } catch (error) {
    throw wrapQdrantError(error, "Failed to delete document vectors from Qdrant.");
  }
}

module.exports = {
  createPointId,
  initializeCollection,
  checkCollectionHealth,
  upsertDocumentChunks,
  searchSimilarChunks,
  deleteDocumentVectors
};
