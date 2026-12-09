
const express = require("express");
const upload = require("../middleware/uploadMiddleware");

const {
  uploadDocument,
  getDocuments,
  deleteDocument,
  previewDocument,
  downloadDocument
} = require("../controllers/documentController");

const router = express.Router();

router.get("/", getDocuments);
router.post("/upload", upload.single("document"), uploadDocument);

// Preview and download saved PDFs
router.get("/:id/preview", previewDocument);
router.get("/:id/download", downloadDocument);

router.delete("/:id", deleteDocument);

module.exports = router;
