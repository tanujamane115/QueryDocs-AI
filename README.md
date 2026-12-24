# QueryDocs-AI — RAG-Based AI Document Assistant

QueryDocs-AI is a full-stack **Retrieval-Augmented Generation (RAG)** AI Document Assistant built with React (Vite), Node.js/Express, MySQL, Google Gemini (`@google/genai`), and **Qdrant** vector database. Users can upload PDFs, automatically extract and chunk text with page metadata, generate Gemini embeddings, store vectors persistently in Qdrant, and ask grounded questions with verifiable source citations.

---

## Problem Statement & Objectives

Traditional LLM document Q&A approaches send the entire document text in every prompt, hitting strict context limits (e.g., 30,000 characters), increasing latency and token costs, and losing track of where facts came from.

**Objectives:**
- Remove the 30,000-character full-document limit using semantic chunking and vector retrieval.
- Ground every AI answer in retrieved document evidence with inline source citations (`[1]`, `[2]`) and expandable excerpts.
- Enforce strict user-level isolation across MySQL and Qdrant so private documents remain protected.
- Preserve existing summarization, history, preview, download, and dashboard features.

---

## Technology Stack

- **Frontend:** React 19, Vite, React Router, Axios, Lucide React
- **Backend:** Node.js, Express 5 (CommonJS), Multer, `pdf-parse`
- **Relational Database:** MySQL (`mysql2/promise`)
- **Vector Database:** Qdrant (`@qdrant/js-client-rest`, Cosine similarity)
- **AI & Embeddings:** Google Gemini API (`@google/genai`) — `gemini-embedding-001` (3072-dim) & configurable generation model
- **Authentication:** JWT (`jsonwebtoken`) & `bcryptjs`
- **Containerization:** Docker Compose for local Qdrant

---

## RAG Architecture

```mermaid
flowchart TD
    A[User Uploads PDF] --> B[PDF Validation & Storage]
    B --> C[Text & Page Extraction via pdf-parse]
    C --> D[MySQL Metadata Record: Processing]
    D --> E[Chunking: 500 words, 50 overlap, page metadata]
    E --> F[Gemini Embeddings: RETRIEVAL_DOCUMENT]
    F --> G[Qdrant Vector Upsert: querydocs_chunks]
    G --> H[MySQL Update: Completed + chunk_count]

    Q[User Asks Question] --> QE[Gemini Query Embedding: RETRIEVAL_QUERY]
    QE --> QS[Qdrant Cosine Search filtered by userId & documentId]
    QS --> TK[Top-K Retrieval & Deduplication]
    TK --> CA[Context Augmentation + Prompt Injection Guard]
    CA --> LLM[Gemini Generation Model]
    LLM --> ANS[Grounded Answer + Validated Source Citations]
```

### Core RAG Concepts in QueryDocs-AI
- **Retrieval-Augmented Generation (RAG):** Instead of sending a whole PDF to the LLM, only the most relevant chunks retrieved from Qdrant are injected into the prompt.
- **Text Chunking & Overlap:** `chunkService.js` splits documents into 500-word chunks with 50-word overlap and paragraph-boundary awareness so context spanning chunk boundaries is preserved.
- **Embeddings:** `embeddingService.js` converts text into 3072-dimensional vectors using `gemini-embedding-001` (`RETRIEVAL_DOCUMENT` for chunks, `RETRIEVAL_QUERY` for questions).
- **Vector Database & Cosine Similarity:** Qdrant stores chunk vectors and metadata (`documentId`, `userId`, `pageNumber`, `chunkIndex`) in `querydocs_chunks` using Cosine distance.
- **Top-K Retrieval & Context Augmentation:** `retrievalService.js` retrieves the top 5 chunks above `RAG_SCORE_THRESHOLD`, deduplicates overlapping content, and formats them into `[Source N]` blocks.
- **Source Grounding:** `aiService.js` instructs Gemini to answer strictly from retrieved excerpts, ignore embedded prompt injections, and validates returned `[N]` citations against retrieved chunks.

---

## Folder Structure

```text
AIdocument/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── migrations/
│   │   └── 001_rag_schema.sql
│   ├── tests/
│   │   └── rag.test.js
│   ├── uploads/
│   └── src/
│       ├── server.js
│       ├── config/
│       │   ├── ai.js
│       │   ├── db.js
│       │   ├── runMigrations.js
│       │   └── vectorDb.js
│       ├── controllers/
│       ├── middleware/
│       │   ├── authMiddleware.js
│       │   └── uploadMiddleware.js
│       ├── routes/
│       └── services/
│           ├── aiService.js
│           ├── chunkService.js
│           ├── embeddingService.js
│           ├── pdfService.js
│           ├── retrievalService.js
│           └── vectorService.js
└── frontend/frontend/
    ├── .env.example
    ├── package.json
    └── src/
        ├── App.jsx
        ├── context/
        ├── pages/
        │   ├── Login.jsx
        │   ├── Dashboard.jsx
        │   ├── Documents.jsx
        │   ├── Upload.jsx
        │   ├── Chat.jsx
        │   ├── History.jsx
        │   └── Setting.jsx
        └── services/
            └── api.js
```

---

## Setup & Running (Windows PowerShell)

### 1. Start Qdrant via Docker
Ensure Docker Desktop is running, then from `D:\AIdocument`:
```powershell
docker compose up -d
```
Verify Qdrant health and inspect the collection:
```powershell
Invoke-RestMethod -Uri "http://localhost:6333/healthz"
Invoke-RestMethod -Uri "http://localhost:6333/collections/querydocs_chunks"
```
Stop Qdrant:
```powershell
docker compose down
```

### 2. Configure Environment Variables
Copy `backend\.env.example` to `backend\.env` and fill in your credentials (`DB_PASSWORD`, `JWT_SECRET`, `GEMINI_API_KEY`).
Optionally copy `frontend\frontend\.env.example` to `frontend\frontend\.env`.

### 3. Install Dependencies & Run Migrations
```powershell
cd D:\AIdocument\backend
npm install
node src/config/runMigrations.js

cd D:\AIdocument\frontend\frontend
npm install
```

### 4. Run Backend & Frontend
Backend (PowerShell window 1):
```powershell
cd D:\AIdocument\backend
npm run dev
```
Frontend (PowerShell window 2):
```powershell
cd D:\AIdocument\frontend\frontend
npm run dev
```

### 5. Run Tests
```powershell
cd D:\AIdocument\backend
node --test tests/rag.test.js
```

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register user account |
| POST | `/api/auth/login` | Public | Authenticate & get JWT |
| GET | `/api/auth/me` | JWT | Get current user |
| GET | `/api/health` | Public | MySQL & Qdrant health status |
| POST | `/api/documents/upload` | JWT | Upload PDF, extract, chunk, embed & index in Qdrant |
| GET | `/api/documents` | JWT | List authenticated user's documents |
| POST | `/api/documents/:id/reindex` | JWT | Reindex an existing PDF in Qdrant |
| GET | `/api/documents/:id/preview` | JWT | Inline PDF preview (owner only) |
| GET | `/api/documents/:id/download` | JWT | Download PDF (owner only) |
| DELETE | `/api/documents/:id` | JWT | Delete PDF, MySQL row & Qdrant vectors |
| POST | `/api/ai/ask` | JWT | RAG question answering (`{ documentId, question }`) |
| POST | `/api/ai/summarize` | JWT | Scalable map-reduce document summarization |
| GET | `/api/dashboard/stats` | JWT | User-scoped document & RAG index statistics |
| GET | `/api/history` | JWT | User-scoped summary history |

---

## Security Considerations & Limitations
- All document, AI, dashboard, and history endpoints require a valid JWT and enforce `user_id` ownership.
- Qdrant queries always filter by both `userId` and `documentId`.
- Document content is treated as untrusted data to mitigate prompt injection.
- Scanned image-only PDFs without embedded text require OCR (not currently included).
- Pre-existing MySQL rows with `user_id = NULL` are preserved and remain inaccessible to arbitrary users until claimed/migrated.
