const db = require("../config/db");

// Get all saved summaries for the authenticated user
async function getHistory(req, res) {
  try {
    const [rows] = await db.execute(
      `SELECT id, filename, total_pages, document_id, created_at
       FROM summary_history
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({
      success: true,
      history: rows
    });
  } catch (error) {
    console.error("History fetch error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to fetch history."
    });
  }
}

// Get one saved summary owned by the authenticated user
async function getHistoryById(req, res) {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM summary_history WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Summary not found."
      });
    }

    res.json({
      success: true,
      summary: rows[0]
    });
  } catch (error) {
    console.error("History detail error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to fetch summary."
    });
  }
}

// Delete a saved summary owned by the authenticated user
async function deleteHistory(req, res) {
  try {
    const [result] = await db.execute(
      "DELETE FROM summary_history WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: "Summary not found."
      });
    }

    res.json({
      success: true,
      message: "Summary deleted successfully."
    });
  } catch (error) {
    console.error("History delete error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to delete summary."
    });
  }
}

module.exports = {
  getHistory,
  getHistoryById,
  deleteHistory
};
