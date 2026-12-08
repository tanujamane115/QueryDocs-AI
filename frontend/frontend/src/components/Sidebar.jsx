
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Files,
  Upload,
  MessageSquare,
  History,
  Settings,
  Brain
} from 'lucide-react';

const links = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'My Documents', path: '/documents', icon: Files },
  { name: 'Upload Document', path: '/upload', icon: Upload },
  { name: 'AI Chat', path: '/chat', icon: MessageSquare },
  { name: 'History', path: '/history', icon: History },
  { name: 'Settings', path: '/settings', icon: Settings }
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <Brain size={28} />
        <span>DocuMind <b>AI</b></span>
      </div>

      <p className="nav-label">WORKSPACE</p>

      <nav>
        {links.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={19} />
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-profile">
        <div className="avatar">U</div>
        <div>
          <b>User Account</b>
          <p>Free Plan</p>
        </div>
      </div>
    </aside>
  );
}
