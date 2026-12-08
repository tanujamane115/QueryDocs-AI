
const db = require('../config/db');

// Get all saved summaries
async function getHistory(req, res) {
  try {
    const [rows] = await db.execute(
      `SELECT id, filename, total_pages, created_at
       FROM summary_history
       ORDER BY created_at DESC`
    );

    res.json({
      success: true,
      history: rows
    });
  } catch (error) {
    console.error('History fetch error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch history.'
    });
  }
}

// Get one saved summary
async function getHistoryById(req, res) {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM summary_history WHERE id = ?',
      [req.params.id]
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Summary not found.'
      });
    }

    res.json({
      success: true,
      summary: rows[0]
    });
  } catch (error) {
    console.error('History detail error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Unable to fetch summary.'
    });
  }
}

// Delete a saved summary
async function deleteHistory(req, res) {
  try {
    const [result] = await db.execute(
      'DELETE FROM summary_history WHERE id = ?',
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: 'Summary not found.'
      });
    }

    res.json({
      success: true,
      message: 'Summary deleted successfully.'
    });
  } catch (error) {
    console.error('History delete error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Unable to delete summary.'
    });
  }
}

module.exports = {
  getHistory,
  getHistoryById,
  deleteHistory
};
