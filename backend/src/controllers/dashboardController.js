const db = require("../config/db");

async function getDashboardStats(req, res) {
  try {
    const userId = req.user.id;

    const [documentStats] = await db.execute(
      `SELECT
        COUNT(*) AS totalDocuments,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS processedDocuments,
        SUM(CASE WHEN indexing_status = 'Completed' THEN 1 ELSE 0 END) AS indexedDocuments,
        SUM(CASE WHEN indexing_status IN ('Pending', 'Processing') THEN 1 ELSE 0 END) AS pendingIndexing,
        SUM(CASE WHEN indexing_status = 'Failed' THEN 1 ELSE 0 END) AS failedIndexing,
        COALESCE(SUM(CASE WHEN indexing_status = 'Completed' THEN chunk_count ELSE 0 END), 0) AS totalIndexedChunks,
        COALESCE(SUM(file_size_bytes), 0) AS storageBytes
      FROM documents
      WHERE user_id = ?`,
      [userId]
    );

    const [recentDocuments] = await db.execute(
      `SELECT
        id,
        filename,
        file_size_bytes,
        total_pages,
        status,
        indexing_status,
        chunk_count,
        created_at
      FROM documents
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 5`,
      [userId]
    );

    const stats = documentStats[0];

    res.json({
      success: true,
      stats: {
        totalDocuments: Number(stats.totalDocuments || 0),
        processedDocuments: Number(stats.processedDocuments || 0),
        indexedDocuments: Number(stats.indexedDocuments || 0),
        pendingIndexing: Number(stats.pendingIndexing || 0),
        failedIndexing: Number(stats.failedIndexing || 0),
        totalIndexedChunks: Number(stats.totalIndexedChunks || 0),
        storageBytes: Number(stats.storageBytes || 0),
        storageMB: Number(
          (Number(stats.storageBytes || 0) / (1024 * 1024)).toFixed(2)
        ),
        aiConversations: null
      },
      recentDocuments
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load dashboard data."
    });
  }
}

module.exports = { getDashboardStats };
