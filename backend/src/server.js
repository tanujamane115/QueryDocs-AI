require("dotenv").config();

const express = require("express");
const cors = require("cors");

const documentRoutes = require("./routes/documentRoutes");
const aiRoutes = require("./routes/aiRoutes");
const historyRoutes = require("./routes/historyRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const authRoutes = require("./routes/authRoutes");
const { checkCollectionHealth } = require("./services/vectorService");
const db = require("./config/db");

const app = express();

app.use(cors({
  origin: true,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204
}));
app.use(express.json({ limit: "2mb" }));

app.use("/api/documents", documentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "QueryDocs-AI RAG Document Assistant API is running"
  });
});

app.get("/api/health", async (req, res) => {
  const health = {
    success: true,
    mysql: "unknown",
    qdrant: "unknown"
  };

  try {
    await db.query("SELECT 1");
    health.mysql = "connected";
  } catch (err) {
    health.success = false;
    health.mysql = err.message;
  }

  try {
    const qdrantHealth = await checkCollectionHealth();
    health.qdrant = qdrantHealth;
  } catch (err) {
    health.success = false;
    health.qdrant = err.message;
  }

  return res.status(health.success ? 200 : 503).json(health);
});

// Central error handler
app.use((err, req, res, next) => {
  console.error("API error:", err.message);

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      message: "PDF must not exceed 5 MB."
    });
  }

  return res.status(400).json({
    success: false,
    message: err.message || "Something went wrong."
  });
});

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
