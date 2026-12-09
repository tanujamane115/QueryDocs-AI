
import { useEffect, useState } from 'react';
import { Search, FileText, Trash2, Eye, Download } from 'lucide-react';
import api from '../services/api';

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchDocuments = async () => {
    try {
      const response = await api.get('/documents');
      setDocuments(response.data.documents || []);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
      alert('Unable to load documents.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const formatSize = bytes => {
    const size = Number(bytes || 0);

    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatDate = date => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const filtered = documents.filter(doc =>
    doc.filename.toLowerCase().includes(search.toLowerCase()) &&
    (filter === 'All' || doc.status === filter)
  );

  const removeDocument = async id => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      await api.delete(`/documents/${id}`);
      setDocuments(prev => prev.filter(doc => doc.id !== id));
    } catch (error) {
      console.error('Delete error:', error);
      alert(error.response?.data?.message || 'Unable to delete document.');
    }
  };

  const downloadDocument = async id => {
    try {
      const response = await api.get(`/documents/${id}/download`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'document.pdf';
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert('Download is not available yet.');
    }
  };

  return (
    <div>
      <h1 className="page-heading">My Documents</h1>
      <p className="muted">Manage and organize your uploaded documents.</p>

      <div className="documents-toolbar">
        <div className="search-bar">
          <Search size={18} />
          <input
            placeholder="Search documents..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="All">All</option>
          <option value="Completed">Completed</option>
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
          filtered.map(doc => (
            <div className="document-card" key={doc.id}>
              <FileText size={25} />

              <div className="document-info">
                <h4>{doc.filename}</h4>
                <p>{formatSize(doc.file_size_bytes)} · {formatDate(doc.created_at)}</p>
              </div>

              <span className={`status-badge ${doc.status.toLowerCase()}`}>
                {doc.status}
              </span>

              <button
                className="icon-btn"
                title="Preview"
                disabled
              >
                <Eye size={17} />
              </button>

              <button
                className="icon-btn"
                title="Download"
                onClick={() => downloadDocument(doc.id)}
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
          ))
        )}
      </div>
    </div>
  );
}
