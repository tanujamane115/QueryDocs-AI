import { useEffect, useState } from 'react';
import {
  Send,
  Bot,
  User,
  LoaderCircle,
  FileText,
  ChevronDown,
  ChevronUp,
  BookOpen
} from 'lucide-react';

import api from '../services/api';
import { useDocument } from '../context/DocumentContext';

export default function Chat() {
  const { document: selectedDoc, setDocument: setSelectedDoc } = useDocument();

  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expandedSources, setExpandedSources] = useState({});

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        const response = await api.get('/documents');
        const docs = response.data.documents || [];
        setDocuments(docs);

        // Sync or auto-select an indexed document if none is selected
        const indexedDocs = docs.filter((d) => d.indexing_status === 'Completed');
        if (selectedDoc?.id) {
          const match = docs.find((d) => d.id === selectedDoc.id);
          if (match) {
            setSelectedDoc({
              id: match.id,
              filename: match.filename,
              totalPages: match.total_pages,
              indexingStatus: match.indexing_status,
              chunkCount: match.chunk_count
            });
          } else {
            setSelectedDoc(null);
          }
        } else if (indexedDocs.length > 0) {
          const first = indexedDocs[0];
          setSelectedDoc({
            id: first.id,
            filename: first.filename,
            totalPages: first.total_pages,
            indexingStatus: first.indexing_status,
            chunkCount: first.chunk_count
          });
        }
      } catch (err) {
        setError(
          err.response?.data?.message || 'Unable to load your documents.'
        );
      } finally {
        setDocsLoading(false);
      }
    };

    fetchDocuments();
  }, []);

  const handleSelectDocument = (e) => {
    const docId = Number(e.target.value);
    const match = documents.find((d) => d.id === docId);
    if (match) {
      setSelectedDoc({
        id: match.id,
        filename: match.filename,
        totalPages: match.total_pages,
        indexingStatus: match.indexing_status,
        chunkCount: match.chunk_count
      });
      setMessages([]);
      setError('');
    }
  };

  const toggleSources = (msgIndex) => {
    setExpandedSources((prev) => ({
      ...prev,
      [msgIndex]: !prev[msgIndex]
    }));
  };

  const sendMessage = async (e) => {
    e.preventDefault();

    if (!question.trim() || !selectedDoc?.id || loading) return;

    if (selectedDoc.indexingStatus !== 'Completed') {
      setError('This document is not indexed yet. Please index it on the Documents page first.');
      return;
    }

    const userQuestion = question.trim();

    setMessages((prev) => [
      ...prev,
      { role: 'user', text: userQuestion }
    ]);

    setQuestion('');
    setLoading(true);
    setError('');

    try {
      const response = await api.post('/ai/ask', {
        documentId: selectedDoc.id,
        question: userQuestion
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: response.data.answer,
          sources: response.data.sources || [],
          retrievedChunks: response.data.retrievedChunks || 0
        }
      ]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to get an answer. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const isDocReady = selectedDoc?.id && selectedDoc.indexingStatus === 'Completed';

  return (
    <div className="page-container">
      <div className="page-heading">
        <h2>AI Document Chat</h2>
        <p className="muted">
          Ask questions grounded in your indexed PDF documents using semantic RAG retrieval.
        </p>
      </div>

      <div className="card" style={{ padding: 25, marginTop: 20 }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 15,
          flexWrap: 'wrap',
          paddingBottom: 18,
          borderBottom: '1px solid var(--border)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 240 }}>
            <FileText size={20} color="#6F5846" />
            <select
              value={selectedDoc?.id || ''}
              onChange={handleSelectDocument}
              disabled={docsLoading || documents.length === 0}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: 'white'
              }}
            >
              <option value="" disabled>
                {docsLoading
                  ? 'Loading documents...'
                  : documents.length === 0
                    ? 'No uploaded documents found'
                    : 'Select a document to chat with'}
              </option>
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.filename} ({doc.indexing_status === 'Completed'
                    ? `${doc.chunk_count} chunks`
                    : doc.indexing_status})
                </option>
              ))}
            </select>
          </div>

          {selectedDoc && (
            <span className={`status-badge ${(selectedDoc.indexingStatus || 'pending').toLowerCase()}`}>
              {selectedDoc.indexingStatus === 'Completed'
                ? `Indexed · ${selectedDoc.chunkCount} chunks`
                : selectedDoc.indexingStatus}
            </span>
          )}
        </div>

        {!docsLoading && documents.length === 0 && (
          <p className="error-message" style={{ marginTop: 15 }}>
            No documents uploaded yet. Please upload a PDF first.
          </p>
        )}

        {selectedDoc && selectedDoc.indexingStatus !== 'Completed' && (
          <p className="error-message" style={{ marginTop: 15 }}>
            Selected document status is &quot;{selectedDoc.indexingStatus}&quot;. Reindex it on My Documents before chatting.
          </p>
        )}

        <div style={{ marginTop: 25 }}>
          {messages.length === 0 && isDocReady && (
            <p className="muted" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bot size={20} /> Start asking questions about <b>{selectedDoc.filename}</b>.
            </p>
          )}

          {messages.map((msg, index) => (
            <div
              key={index}
              style={{
                marginBottom: 20,
                padding: 16,
                borderRadius: 12,
                background: msg.role === 'user' ? '#F3EFE6' : '#FFFFFF',
                border: '1px solid var(--border)'
              }}
            >
              <strong style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                {msg.role === 'user' ? (
                  <><User size={17} /> You</>
                ) : (
                  <><Bot size={17} /> QueryDocs AI</>
                )}
              </strong>

              <p style={{ whiteSpace: 'pre-wrap', marginTop: 8, lineHeight: 1.55 }}>
                {msg.text}
              </p>

              {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                  <button
                    type="button"
                    onClick={() => toggleSources(index)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontWeight: 600,
                      fontSize: 13,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <BookOpen size={15} />
                    Sources ({msg.sources.length})
                    {expandedSources[index] ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  {expandedSources[index] && (
                    <div style={{ marginTop: 10, display: 'grid', gap: 10 }}>
                      {msg.sources.map((src) => (
                        <div
                          key={`${src.sourceId}-${src.chunkIndex}`}
                          style={{
                            padding: 12,
                            borderRadius: 8,
                            background: 'var(--bg)',
                            border: '1px solid var(--border)',
                            fontSize: 13
                          }}
                        >
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexWrap: 'wrap',
                            fontWeight: 600,
                            color: 'var(--primary)',
                            marginBottom: 6
                          }}>
                            <span>
                              [{src.sourceId}] {src.filename}
                              {src.pageNumber ? ` · Page ${src.pageNumber}` : ''}
                              {` · Chunk #${src.chunkIndex}`}
                            </span>
                            <span className="muted">
                              Similarity: {(src.similarityScore * 100).toFixed(1)}%
                            </span>
                          </div>
                          <p style={{ color: 'var(--text)', lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>
                            {src.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <p className="muted" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <LoaderCircle size={18} /> Retrieving relevant chunks and generating answer...
            </p>
          )}

          {error && (
            <p className="error-message">{error}</p>
          )}
        </div>

        <form
          onSubmit={sendMessage}
          style={{ display: 'flex', gap: 10, marginTop: 20 }}
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask something about your document..."
            disabled={!isDocReady || loading}
            style={{
              flex: 1,
              padding: '11px 14px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'white'
            }}
          />

          <button
            className="primary-btn"
            type="submit"
            disabled={!isDocReady || loading || !question.trim()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
          >
            <Send size={17} />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
