const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");

const {
  testGemini,
  summarizeDocument,
  askDocumentQuestion
} = require("../controllers/aiController");

const router = express.Router();

router.get("/test", testGemini);
router.post("/summarize", authMiddleware, summarizeDocument);
router.post("/ask", authMiddleware, askDocumentQuestion);

module.exports = router;
