require("dotenv").config();
const db = require("./db");

async function columnExists(tableName, columnName) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return rows[0].cnt > 0;
}

async function indexExists(tableName, indexName) {
  const [rows] = await db.query(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND INDEX_NAME = ?`,
    [tableName, indexName]
  );
  return rows[0].cnt > 0;
}

async function runMigrations() {
  const documentColumns = [
    {
      name: "user_id",
      sql: "ALTER TABLE documents ADD COLUMN user_id INT NULL DEFAULT NULL"
    },
    {
      name: "indexing_status",
      sql: "ALTER TABLE documents ADD COLUMN indexing_status ENUM('Pending', 'Processing', 'Completed', 'Failed') NOT NULL DEFAULT 'Pending'"
    },
    {
      name: "chunk_count",
      sql: "ALTER TABLE documents ADD COLUMN chunk_count INT NOT NULL DEFAULT 0"
    },
    {
      name: "indexed_at",
      sql: "ALTER TABLE documents ADD COLUMN indexed_at TIMESTAMP NULL DEFAULT NULL"
    },
    {
      name: "embedding_model",
      sql: "ALTER TABLE documents ADD COLUMN embedding_model VARCHAR(100) NULL DEFAULT NULL"
    },
    {
      name: "indexing_error",
      sql: "ALTER TABLE documents ADD COLUMN indexing_error TEXT NULL"
    }
  ];

  for (const col of documentColumns) {
    if (!(await columnExists("documents", col.name))) {
      await db.query(col.sql);
      console.log(`Added column documents.${col.name}`);
    }
  }

  const summaryColumns = [
    {
      name: "user_id",
      sql: "ALTER TABLE summary_history ADD COLUMN user_id INT NULL DEFAULT NULL"
    },
    {
      name: "document_id",
      sql: "ALTER TABLE summary_history ADD COLUMN document_id INT NULL DEFAULT NULL"
    }
  ];

  for (const col of summaryColumns) {
    if (!(await columnExists("summary_history", col.name))) {
      await db.query(col.sql);
      console.log(`Added column summary_history.${col.name}`);
    }
  }

  const indexes = [
    {
      table: "documents",
      name: "idx_documents_user_id",
      sql: "CREATE INDEX idx_documents_user_id ON documents (user_id)"
    },
    {
      table: "documents",
      name: "idx_documents_indexing_status",
      sql: "CREATE INDEX idx_documents_indexing_status ON documents (indexing_status)"
    },
    {
      table: "summary_history",
      name: "idx_summary_history_user_id",
      sql: "CREATE INDEX idx_summary_history_user_id ON summary_history (user_id)"
    }
  ];

  for (const idx of indexes) {
    if (!(await indexExists(idx.table, idx.name))) {
      await db.query(idx.sql);
      console.log(`Created index ${idx.name} on ${idx.table}`);
    }
  }
}

if (require.main === module) {
  runMigrations()
    .then(async () => {
      console.log("Database migrations completed successfully.");
      await db.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("Migration error:", err.message);
      await db.end().catch(() => {});
      process.exit(1);
    });
}

module.exports = { runMigrations };
