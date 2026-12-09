
const db = require("../config/db");

async function getDashboardStats(req, res) {
  try {
    const [documentStats] = await db.execute(`
      SELECT
        COUNT(*) AS totalDocuments,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS processedDocuments,
        COALESCE(SUM(file_size_bytes), 0) AS storageBytes
      FROM documents
    `);

    const [recentDocuments] = await db.execute(`
      SELECT
        id,
        filename,
        file_size_bytes,
        total_pages,
        status,
        created_at
      FROM documents
      ORDER BY created_at DESC
      LIMIT 5
    `);

    const stats = documentStats[0];

    res.json({
      success: true,
      stats: {
        totalDocuments: Number(stats.totalDocuments || 0),
        processedDocuments: Number(stats.processedDocuments || 0),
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
