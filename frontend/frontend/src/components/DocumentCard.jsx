
import { FileText, MoreVertical } from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function DocumentCard({ document }) {
  return (
    <div className="document-card">
      <FileText size={25} color="#6F5846" />
      <div className="document-info">
        <h4>{document.name}</h4>
        <p>{document.size} · {document.date}</p>
      </div>
      <StatusBadge status={document.status} />
      <button className="icon-btn" aria-label="Document options">
        <MoreVertical size={19} />
      </button>
    </div>
  );
}
