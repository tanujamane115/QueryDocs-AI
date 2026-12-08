import { FileText, Copy, Download } from 'lucide-react';

export default function Summaries() {
  return (
    <div className="page-container">
      <h2>AI Summaries</h2>
      <p className="muted">Your document summaries.</p>

      <div className="card" style={{ padding: 25, marginTop: 20 }}>
        <FileText size={30} />
        <h3>Document Summary</h3>
        <p>Upload a document and generate an AI-powered summary.</p>

        <button disabled><Copy size={16} /> Copy</button>
        <button disabled><Download size={16} /> Download</button>
      </div>
    </div>
  );
}