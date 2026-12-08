
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  Sparkles,
  MessageCircle,
  LoaderCircle,
  CheckCircle
} from 'lucide-react';

import api from '../services/api';
import { useDocument } from '../context/DocumentContext';

export default function Upload() {
  const navigate = useNavigate();
  const { setDocument } = useDocument();

  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState('');
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  const processPDF = async () => {
    if (!file) {
      setError('Please select a PDF first.');
      return;
    }

    setLoading(true);
    setError('');
    setSummary(null);
    setDocument(null);

    try {
      setStage('Uploading and extracting PDF text...');

      const formData = new FormData();
      formData.append('document', file);

      const uploadResponse = await api.post(
        '/documents/upload',
        formData
      );

      const doc = uploadResponse.data.document;

      if (!doc?.extractedText?.trim()) {
        throw new Error('No readable text found in this PDF.');
      }

      // Save document for the AI Chat page
      setDocument({
        filename: doc.filename,
        pages: doc.totalPages,
        text: doc.extractedText
      });

      setStage('Generating your AI summary...');

     const summaryResponse = await api.post('/ai/summarize', {
  documentText: doc.extractedText,
  filename: doc.filename,
  totalPages: doc.totalPages
});
      setSummary({
        filename: doc.filename,
        pages: doc.totalPages,
        result: summaryResponse.data.summary
      });

      setStage('Summary generated successfully!');

    } catch (err) {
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

  return (
    <div className="page-container">

      <div className="page-heading">
        <h2>Upload Document</h2>
        <p className="muted">
          Upload your PDF and generate an AI-powered summary.
        </p>
      </div>

      <div className="upload-area" style={{ marginTop: 25 }}>
        <UploadCloud size={48} />

        <h3>Upload your PDF document</h3>
        <p>Choose a PDF from your computer</p>

        <input
          type="file"
          accept=".pdf,application/pdf"
          disabled={loading}
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setSummary(null);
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
          style={{ marginTop: 20 }}
        >
          {loading ? (
            <>
              <LoaderCircle size={17} />
              Processing...
            </>
          ) : (
            <>
              <Sparkles size={17} />
              Generate AI Summary
            </>
          )}
        </button>

        {stage && <p style={{ marginTop: 18 }}>{stage}</p>}

        {error && (
          <p className="error-message">{error}</p>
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
                {summary.filename} · {summary.pages} pages
              </p>
            </div>

            <CheckCircle color="#788B70" size={25} />
          </div>

          <div className="summary-content">
            {typeof summary.result === 'string' ? (
              <p>{summary.result}</p>
            ) : (
              <pre>
                {JSON.stringify(summary.result, null, 2)}
              </pre>
            )}
          </div>

          <button
            className="primary-btn"
            onClick={() => navigate('/chat')}
            style={{ marginTop: 20 }}
          >
            <MessageCircle size={17} />
            Ask AI
          </button>

        </div>
      )}

    </div>
  );
}
