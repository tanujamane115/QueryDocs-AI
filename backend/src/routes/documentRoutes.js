const express = require("express");
const router = express.Router();

const upload = require("../middleware/uploadMiddleware");
const authMiddleware = require("../middleware/authMiddleware");

const {
  uploadDocument,
  reindexDocument,
  getDocuments,
  deleteDocument,
  previewDocument,
  downloadDocument
} = require("../controllers/documentController");

// Require login for every document operation
router.use(authMiddleware);

router.get("/", getDocuments);
router.post("/upload", upload.single("document"), uploadDocument);
router.post("/:id/reindex", reindexDocument);

router.get("/:id/preview", previewDocument);
router.get("/:id/download", downloadDocument);

router.delete("/:id", deleteDocument);

module.exports = router;
