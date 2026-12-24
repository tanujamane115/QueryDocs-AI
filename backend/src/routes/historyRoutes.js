const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");

const {
  getHistory,
  getHistoryById,
  deleteHistory
} = require("../controllers/historyController");

router.use(authMiddleware);

router.get("/", getHistory);
router.get("/:id", getHistoryById);
router.delete("/:id", deleteHistory);

module.exports = router;
