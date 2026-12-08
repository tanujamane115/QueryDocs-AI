
import { Bell, Search } from 'lucide-react';

export default function Header({ title }) {
  return (
    <header className="top-header">
      <div>
        <h2>{title}</h2>
        <p>Welcome to your document workspace</p>
      </div>

      <div className="header-actions">
        <button className="icon-btn" aria-label="Search">
          <Search size={19} />
        </button>
        <button className="icon-btn" aria-label="Notifications">
          <Bell size={19} />
        </button>
        <div className="avatar">U</div>
      </div>
    </header>
  );
}
