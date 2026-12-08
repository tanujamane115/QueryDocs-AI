
const express = require("express");

const {
  testGemini,
  summarizeDocument,
  askDocumentQuestion
} = require("../controllers/aiController");

const router = express.Router();

router.get("/test", testGemini);
router.post("/summarize", summarizeDocument);
router.post("/ask", askDocumentQuestion);

module.exports = router;
