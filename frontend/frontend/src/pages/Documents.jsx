
import { useState } from 'react';
import { Search, FileText, Trash2, Eye, Download } from 'lucide-react';

const initialDocuments = [
  { id: 1, name: 'Project_Report.pdf', size: '2.4 MB', date: 'Today', status: 'Completed' },
  { id: 2, name: 'Research_Paper.pdf', size: '1.8 MB', date: 'Yesterday', status: 'Completed' },
  { id: 3, name: 'Business_Proposal.pdf', size: '3.2 MB', date: 'Dec 5', status: 'Processing' }
];

export default function Documents() {
  const [documents, setDocuments] = useState(initialDocuments);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const filtered = documents.filter(doc =>
    doc.name.toLowerCase().includes(search.toLowerCase()) &&
    (filter === 'All' || doc.status === filter)
  );

  const removeDocument = id => {
    if (window.confirm('Delete this document?')) {
      setDocuments(prev => prev.filter(doc => doc.id !== id));
    }
  };

  return (
    <div>
      <h1 className="page-heading">My Documents</h1>
      <p className="muted">Manage and organize your uploaded documents.</p>

      <div className="documents-toolbar">
        <div className="search-bar">
          <Search size={18}/>
          <input
            placeholder="Search documents..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option>All</option>
          <option>Completed</option>
          <option>Processing</option>
        </select>
      </div>

      <div className="card documents-table">
        {filtered.length === 0 ? (
          <p className="muted">No documents found.</p>
        ) : filtered.map(doc => (
          <div className="document-card" key={doc.id}>
            <FileText size={25}/>
            <div className="document-info">
              <h4>{doc.name}</h4>
              <p>{doc.size} · {doc.date}</p>
            </div>
            <span className={`status-badge ${doc.status.toLowerCase()}`}>
              {doc.status}
            </span>
            <button className="icon-btn" title="Preview" disabled>
              <Eye size={17}/>
            </button>
            <button className="icon-btn" title="Download" disabled>
              <Download size={17}/>
            </button>
            <button className="icon-btn" title="Delete" onClick={() => removeDocument(doc.id)}>
              <Trash2 size={17}/>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
