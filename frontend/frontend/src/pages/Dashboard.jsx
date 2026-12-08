
import {
  Files, FileCheck, MessageSquare, HardDrive,
  ArrowRight, Clock
} from 'lucide-react';
import StatCard from '../components/StatCard';
import DocumentCard from '../components/DocumentCard';
import UploadArea from '../components/UploadArea';

const documents = [
  { name: 'Project_Report.pdf', size: '2.4 MB', date: 'Today', status: 'Completed' },
  { name: 'Research_Paper.pdf', size: '1.8 MB', date: 'Yesterday', status: 'Completed' },
  { name: 'Business_Proposal.pdf', size: '3.2 MB', date: 'Dec 5', status: 'Processing' }
];

export default function Dashboard() {
  const handleUpload = (files) => {
    console.log('Selected PDFs:', files);
    alert(`${files.length} PDF file(s) selected`);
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
        <StatCard title="Total Documents" value="24" icon={Files} description="Your uploaded files" />
        <StatCard title="Processed" value="20" icon={FileCheck} description="Successfully analyzed" />
        <StatCard title="AI Conversations" value="48" icon={MessageSquare} description="Questions answered" />
        <StatCard title="Storage Used" value="1.2 GB" icon={HardDrive} description="Of 5 GB available" />
      </div>

      <h3 className="section-title">Upload a document</h3>
      <UploadArea onFilesSelected={handleUpload} />

      <div className="section-heading">
        <h3>Recent Documents</h3>
        <a href="/documents">View all <ArrowRight size={15} /></a>
      </div>

      <div className="recent-list">
        {documents.map((doc) => (
          <DocumentCard key={doc.name} document={doc} />
        ))}
      </div>

      <div className="activity-card">
        <Clock size={19} />
        <div>
          <b>Recent activity</b>
          <p className="muted">Your workspace is ready for your next document.</p>
        </div>
      </div>
    </div>
  );
}
