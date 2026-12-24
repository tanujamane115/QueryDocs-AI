import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  Sparkles,
  MessageCircle,
  LoaderCircle,
  CheckCircle,
  Copy,
  Download,
  AlertTriangle
} from 'lucide-react';

import api from '../services/api';
import { useDocument } from '../context/DocumentContext';

export default function Upload() {
  const navigate = useNavigate();
  const { setDocument } = useDocument();

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState('');
  const [indexedDoc, setIndexedDoc] = useState(null);
  const [summary, setSummary] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const processPDF = async () => {
    if (!file) {
      setError('Please select a PDF first.');
      return;
    }

    setLoading(true);
    setError('');
    setSummary(null);
    setIndexedDoc(null);
    setDocument(null);

    try {
      setStage('Uploading PDF, extracting text, chunking & indexing vectors...');

      const formData = new FormData();
      formData.append('document', file);

      const uploadResponse = await api.post('/documents/upload', formData);
      const doc = uploadResponse.data.document;

      if (!doc?.id) {
        throw new Error('Unexpected upload response from server.');
      }

      const docMeta = {
        id: doc.id,
        filename: doc.filename,
        totalPages: doc.totalPages,
        indexingStatus: doc.indexingStatus || 'Completed',
        chunkCount: doc.chunkCount || 0
      };

      setIndexedDoc(docMeta);
      setDocument(docMeta);

      setStage(
        `Indexed ${doc.chunkCount} chunks in Qdrant. Generating AI summary...`
      );

      const summaryResponse = await api.post('/ai/summarize', {
        documentId: doc.id,
        documentText: doc.extractedText,
        filename: doc.filename,
        totalPages: doc.totalPages
      });

      setSummary({
        filename: doc.filename,
        pages: doc.totalPages,
        chunkCount: doc.chunkCount,
        result: summaryResponse.data.summary
      });

      setStage('Ready for AI Chat!');
    } catch (err) {
      const failedDoc = err.response?.data?.document;
      if (failedDoc?.id) {
        setIndexedDoc({
          id: failedDoc.id,
          filename: failedDoc.filename,
          totalPages: failedDoc.totalPages,
          indexingStatus: failedDoc.indexingStatus || 'Failed',
          chunkCount: failedDoc.chunkCount || 0
        });
      }

      setError(
        err.response?.data?.message ||
        err.message ||
        'Something went wrong.'
      );
      setStage('');
    } finally {
      setLoading(false);
    }
  };

  const copySummary = async () => {
    if (!summary?.result) return;
    const text =
      typeof summary.result === 'string'
        ? summary.result
        : JSON.stringify(summary.result, null, 2);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadSummary = () => {
    if (!summary?.result) return;
    const text =
      typeof summary.result === 'string'
        ? summary.result
        : JSON.stringify(summary.result, null, 2);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${summary.filename.replace(/\.pdf$/i, '')}-summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-container">
      <div className="page-heading">
        <h2>Upload Document</h2>
        <p className="muted">
          Upload your PDF to index it for RAG Chat and generate an AI summary.
        </p>
      </div>

      <div className="upload-area" style={{ marginTop: 25 }}>
        <UploadCloud size={48} />

        <h3>Upload your PDF document</h3>
        <p>Choose a PDF from your computer (max 5 MB)</p>

        <input
          type="file"
          accept=".pdf,application/pdf"
          disabled={loading}
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setSummary(null);
            setIndexedDoc(null);
            setDocument(null);
            setError('');
            setStage('');
          }}
        />

        {file && (
          <div className="selected-file">
            <FileText size={22} />
            <span>{file.name}</span>
          </div>
        )}

        <button
          className="primary-btn"
          onClick={processPDF}
          disabled={!file || loading}
          style={{ marginTop: 20, display: 'inline-flex', alignItems: 'center', gap: 8 }}
        >
          {loading ? (
            <>
              <LoaderCircle size={17} />
              Processing...
            </>
          ) : (
            <>
              <Sparkles size={17} />
              Upload, Index &amp; Summarize
            </>
          )}
        </button>

        {stage && (
          <p style={{ marginTop: 18, fontWeight: 500, color: 'var(--primary)' }}>
            {stage}
          </p>
        )}

        {indexedDoc && (
          <div style={{ marginTop: 12, fontSize: 13 }}>
            {indexedDoc.indexingStatus === 'Completed' ? (
              <span className="status-badge completed">
                Indexed ({indexedDoc.chunkCount} chunks)
              </span>
            ) : (
              <span className="status-badge failed">
                <AlertTriangle size={13} style={{ marginRight: 4 }} />
                Indexing {indexedDoc.indexingStatus}
              </span>
            )}
          </div>
        )}

        {error && (
          <p className="error-message" style={{ marginTop: 12 }}>{error}</p>
        )}
      </div>

      {summary && (
        <div className="card summary-result">
          <div className="summary-header">
            <div>
              <h3>
                <Sparkles size={21} />
                AI Generated Summary
              </h3>

              <p className="muted">
                {summary.filename} · {summary.pages} pages · {summary.chunkCount} indexed chunks
              </p>
            </div>

            <CheckCircle color="#788B70" size={25} />
          </div>

          <div className="summary-content">
            {typeof summary.result === 'string' ? (
              <p style={{ whiteSpace: 'pre-wrap' }}>{summary.result}</p>
            ) : (
              <pre>
                {JSON.stringify(summary.result, null, 2)}
              </pre>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
            <button
              className="primary-btn"
              onClick={() => navigate('/chat')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
            >
              <MessageCircle size={17} />
              Ask AI
            </button>

            <button
              className="secondary-btn"
              onClick={copySummary}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
            >
              <Copy size={16} />
              {copied ? 'Copied!' : 'Copy Summary'}
            </button>

            <button
              className="secondary-btn"
              onClick={downloadSummary}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
            >
              <Download size={16} />
              Download
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
