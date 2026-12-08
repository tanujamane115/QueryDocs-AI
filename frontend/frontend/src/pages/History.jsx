
import { useEffect, useState } from 'react';
import {
  History as HistoryIcon,
  FileText,
  Eye,
  Trash2,
  X,
  LoaderCircle,
  RefreshCw,
  CalendarDays,
  Sparkles
} from 'lucide-react';

import api from '../services/api';

export default function History() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSummary, setSelectedSummary] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  const fetchHistory = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await api.get('/history');
      setHistory(response.data.history || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load summary history.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const viewSummary = async (id) => {
    setViewLoading(true);
    setError('');

    try {
      const response = await api.get(`/history/${id}`);
      setSelectedSummary(response.data.summary);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to open this summary.'
      );
    } finally {
      setViewLoading(false);
    }
  };

  const deleteSummary = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this summary?'
    );

    if (!confirmed) return;

    try {
      await api.delete(`/history/${id}`);

      setHistory(prev =>
        prev.filter(item => item.id !== id)
      );

      if (selectedSummary?.id === id) {
        setSelectedSummary(null);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to delete this summary.'
      );
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString();
  };

  return (
    <div className="page-container">

      <div className="page-heading">
        <div>
          <h2>Summary History</h2>
          <p className="muted">
            View and manage all your previously generated PDF summaries.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={fetchHistory}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {error && (
        <p className="error-message">{error}</p>
      )}

      <div className="card" style={{ marginTop: 25, padding: 25 }}>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          marginBottom: 22
        }}>
          <HistoryIcon size={25} />

          <div>
            <h3>Saved Summaries</h3>
            <p className="muted">
              {history.length} summaries saved
            </p>
          </div>
        </div>

        {loading ? (
          <p className="muted">
            <LoaderCircle size={19} /> Loading history...
          </p>
        ) : history.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '40px 15px'
          }}>
            <FileText size={45} />
            <h3>No summaries yet</h3>
            <p className="muted">
              Your generated PDF summaries will appear here.
            </p>
          </div>
        ) : (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 15
          }}>
            {history.map((item) => (
              <div
                key={item.id}
                className="card"
                style={{
                  padding: 18,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 15,
                  flexWrap: 'wrap'
                }}
              >
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14
                }}>
                  <FileText size={30} />

                  <div>
                    <h4>{item.filename}</h4>

                    <p className="muted">
                      {item.total_pages} pages
                    </p>

                    <p className="muted">
                      <CalendarDays size={14} />
                      {' '}{formatDate(item.created_at)}
                    </p>
                  </div>
                </div>

                <div style={{
                  display: 'flex',
                  gap: 10
                }}>
                  <button
                    className="primary-btn"
                    onClick={() => viewSummary(item.id)}
                    disabled={viewLoading}
                  >
                    <Eye size={16} />
                    View
                  </button>

                  <button
                    className="primary-btn"
                    onClick={() => deleteSummary(item.id)}
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedSummary && (
        <div
          className="card"
          style={{
            marginTop: 25,
            padding: 25
          }}
        >
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12
          }}>
            <h3>
              <Sparkles size={21} />
              AI Generated Summary
            </h3>

            <button
              className="primary-btn"
              onClick={() => setSelectedSummary(null)}
            >
              <X size={17} />
              Close
            </button>
          </div>

          <p className="muted" style={{ marginTop: 12 }}>
            {selectedSummary.filename} · {selectedSummary.total_pages} pages
          </p>

          <div
            className="summary-content"
            style={{ marginTop: 20 }}
          >
            <pre style={{
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere'
            }}>
              {(() => {
                try {
                  const parsed = JSON.parse(selectedSummary.summary);
                  return typeof parsed === 'string'
                    ? parsed
                    : JSON.stringify(parsed, null, 2);
                } catch {
                  return selectedSummary.summary;
                }
              })()}
            </pre>
          </div>
        </div>
      )}

    </div>
  );
}
