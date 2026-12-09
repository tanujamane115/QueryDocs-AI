
import { useEffect, useState } from 'react';
import {
  Files,
  FileCheck,
  MessageSquare,
  HardDrive,
  ArrowRight,
  Clock,
  UploadCloud,
  LoaderCircle,
  RefreshCw
} from 'lucide-react';

import StatCard from '../components/StatCard';
import DocumentCard from '../components/DocumentCard';
import UploadArea from '../components/UploadArea';
import api from '../services/api';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalDocuments: 0,
    processedDocuments: 0,
    storageBytes: 0,
    aiConversations: null
  });

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    try {
      const response = await api.get('/dashboard/stats');

      setStats(response.data.stats);
      setDocuments(response.data.recentDocuments || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load dashboard data.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleUpload = async (files) => {
    if (!files.length) {
      setError('Please select a valid PDF file.');
      return;
    }

    setUploading(true);
    setError('');
    setMessage('');

    try {
      for (const file of files) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds the 5 MB limit.`);
        }

        const formData = new FormData();
        formData.append('document', file);

        const uploadResponse = await api.post(
          '/documents/upload',
          formData
        );

        const doc = uploadResponse.data.document;

        if (!doc?.extractedText?.trim()) {
          throw new Error(
            `${file.name} was uploaded, but no readable text was found.`
          );
        }

        await api.post('/ai/summarize', {
          documentText: doc.extractedText,
          filename: doc.filename,
          totalPages: doc.totalPages
        });
      }

      setMessage(
        `${files.length} PDF file(s) uploaded and summarized successfully.`
      );

      await loadDashboard();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'PDF upload failed.'
      );

      // Refresh in case a PDF was saved before a later step failed
      await loadDashboard();
    } finally {
      setUploading(false);
    }
  };

  const formatStorage = (bytes) => {
    if (!bytes) return '0 MB';

    const mb = bytes / (1024 * 1024);

    if (mb >= 1024) {
      return `${(mb / 1024).toFixed(2)} GB`;
    }

    return `${mb.toFixed(2)} MB`;
  };

  return (
    <div>
      <div className="welcome-section">
        <h1 className="page-heading">Welcome back!</h1>
        <p className="muted">
          Manage your documents and discover insights with AI.
        </p>
      </div>

      <div className="stats-grid">
        <StatCard
          title="Total Documents"
          value={loading ? '...' : stats.totalDocuments}
          icon={Files}
          description="Your uploaded files"
        />

        <StatCard
          title="Processed"
          value={loading ? '...' : stats.processedDocuments}
          icon={FileCheck}
          description="Successfully analyzed"
        />

        <StatCard
          title="AI Conversations"
          value="Not available"
          icon={MessageSquare}
          description="Chat history tracking not added yet"
        />

        <StatCard
          title="Storage Used"
          value={loading ? '...' : formatStorage(stats.storageBytes)}
          icon={HardDrive}
          description="Actual uploaded PDF storage"
        />
      </div>

      <h3 className="section-title">Upload a document</h3>

      <UploadArea
        onFilesSelected={handleUpload}
        disabled={uploading}
      />

      {uploading && (
        <p style={{ marginTop: 15 }}>
          <LoaderCircle size={17} />
          Uploading and generating AI summaries...
        </p>
      )}

      {message && (
        <p className="success-message">{message}</p>
      )}

      {error && (
        <p className="error-message">{error}</p>
      )}

      <div className="section-heading">
        <h3>Recent Documents</h3>
        <a href="/documents">
          View all <ArrowRight size={15} />
        </a>
      </div>

      <div className="recent-list">
        {documents.length > 0 ? (
          documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={{
                name: doc.filename,
                size: formatStorage(doc.file_size_bytes),
                date: new Date(doc.created_at).toLocaleDateString(),
                status: doc.status
              }}
            />
          ))
        ) : (
          <div className="card" style={{ padding: 20 }}>
            <p className="muted">
              {loading
                ? 'Loading documents...'
                : 'No uploaded documents yet.'}
            </p>
          </div>
        )}
      </div>

      <div className="activity-card">
        <Clock size={19} />
        <div>
          <b>Recent activity</b>
          <p className="muted">
            Your dashboard displays your latest uploaded documents.
          </p>
        </div>

        <button
          className="secondary-btn"
          onClick={() => {
            setLoading(true);
            setError('');
            loadDashboard();
          }}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>
    </div>
  );
}
