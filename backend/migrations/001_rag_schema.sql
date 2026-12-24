-- Non-destructive RAG Schema Migration for QueryDocs-AI (MySQL)
-- Preserves all existing tables, records, and unknown-owner documents (user_id remains NULL).
-- Note: For idempotent execution across MySQL versions, use: node src/config/runMigrations.js

ALTER TABLE documents
  ADD COLUMN indexing_status ENUM('Pending', 'Processing', 'Completed', 'Failed') NOT NULL DEFAULT 'Pending',
  ADD COLUMN chunk_count INT NOT NULL DEFAULT 0,
  ADD COLUMN indexed_at TIMESTAMP NULL DEFAULT NULL,
  ADD COLUMN embedding_model VARCHAR(100) NULL DEFAULT NULL,
  ADD COLUMN indexing_error TEXT NULL;

CREATE INDEX idx_documents_user_id ON documents (user_id);
CREATE INDEX idx_documents_indexing_status ON documents (indexing_status);

ALTER TABLE summary_history
  ADD COLUMN user_id INT NULL DEFAULT NULL,
  ADD COLUMN document_id INT NULL DEFAULT NULL;

CREATE INDEX idx_summary_history_user_id ON summary_history (user_id);
