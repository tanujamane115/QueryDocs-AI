import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  FileText,
  Trash2,
  Eye,
  Download,
  RefreshCw,
  MessageCircle,
  LoaderCircle
} from 'lucide-react';
import api from '../services/api';
import { useDocument } from '../context/DocumentContext';

export default function Documents() {
  const navigate = useNavigate();
  const { setDocument } = useDocument();

  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [reindexingId, setReindexingId] = useState(null);
  const [error, setError] = useState('');

  const fetchDocuments = async () => {
    try {
      setError('');
      const response = await api.get('/documents');
      setDocuments(response.data.documents || []);
    } catch (err) {
      console.error('Failed to fetch documents:', err);
      setError(err.response?.data?.message || 'Unable to load documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const formatSize = (bytes) => {
    const size = Number(bytes || 0);
    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const filtered = documents.filter((doc) => {
    const statusValue = doc.indexing_status || doc.status;
    return (
      doc.filename.toLowerCase().includes(search.toLowerCase()) &&
      (filter === 'All' || statusValue === filter)
    );
  });

  const removeDocument = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document and its indexed vectors?')) {
      return;
    }

    try {
      await api.delete(`/documents/${id}`);
      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    } catch (err) {
      console.error('Delete error:', err);
      setError(err.response?.data?.message || 'Unable to delete document.');
    }
  };

  const reindexDocument = async (id) => {
    setReindexingId(id);
    setError('');
    try {
      await api.post(`/documents/${id}/reindex`);
      await fetchDocuments();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reindex document.');
      await fetchDocuments();
    } finally {
      setReindexingId(null);
    }
  };

  const previewDocument = async (id) => {
    try {
      const response = await api.get(`/documents/${id}/preview`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(
        new Blob([response.data], { type: 'application/pdf' })
      );
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError('Preview is unavailable for this document.');
    }
  };

  const downloadDocument = async (doc) => {
    try {
      const response = await api.get(`/documents/${doc.id}/download`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.filename || 'document.pdf';
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Download is unavailable for this document.');
    }
  };

  const openInChat = (doc) => {
    setDocument({
      id: doc.id,
      filename: doc.filename,
      totalPages: doc.total_pages,
      indexingStatus: doc.indexing_status,
      chunkCount: doc.chunk_count
    });
    navigate('/chat');
  };

  return (
    <div>
      <h1 className="page-heading">My Documents</h1>
      <p className="muted">Manage, reindex, preview, and chat with your uploaded documents.</p>

      {error && <p className="error-message" style={{ marginTop: 12 }}>{error}</p>}

      <div className="documents-toolbar">
        <div className="search-bar">
          <Search size={18} />
          <input
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="All">All</option>
          <option value="Completed">Completed</option>
          <option value="Pending">Pending</option>
          <option value="Processing">Processing</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      <div className="card documents-table">
        {loading ? (
          <p className="muted">Loading documents...</p>
        ) : filtered.length === 0 ? (
          <p className="muted">No documents found. Upload a PDF to get started.</p>
        ) : (
          filtered.map((doc) => {
            const indexingStatus = doc.indexing_status || doc.status || 'Pending';
            const isIndexed = indexingStatus === 'Completed';
            const isReindexing = reindexingId === doc.id;

            return (
              <div className="document-card" key={doc.id}>
                <FileText size={25} color="#6F5846" />

                <div className="document-info">
                  <h4>{doc.filename}</h4>
                  <p>
                    {formatSize(doc.file_size_bytes)} · {formatDate(doc.created_at)}
                    {isIndexed ? ` · ${doc.chunk_count || 0} chunks` : ''}
                  </p>
                  {doc.indexing_error && indexingStatus === 'Failed' && (
                    <p style={{ color: '#b42318', fontSize: 12, marginTop: 3 }}>
                      {doc.indexing_error}
                    </p>
                  )}
                </div>

                <span className={`status-badge ${indexingStatus.toLowerCase()}`}>
                  {indexingStatus}
                </span>

                {isIndexed ? (
                  <button
                    className="icon-btn"
                    title="Ask AI"
                    onClick={() => openInChat(doc)}
                  >
                    <MessageCircle size={17} />
                  </button>
                ) : (
                  <button
                    className="icon-btn"
                    title="Reindex Document"
                    disabled={isReindexing}
                    onClick={() => reindexDocument(doc.id)}
                  >
                    {isReindexing ? <LoaderCircle size={17} /> : <RefreshCw size={17} />}
                  </button>
                )}

                <button
                  className="icon-btn"
                  title="Preview"
                  onClick={() => previewDocument(doc.id)}
                >
                  <Eye size={17} />
                </button>

                <button
                  className="icon-btn"
                  title="Download"
                  onClick={() => downloadDocument(doc)}
                >
                  <Download size={17} />
                </button>

                <button
                  className="icon-btn"
                  title="Delete"
                  onClick={() => removeDocument(doc.id)}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
