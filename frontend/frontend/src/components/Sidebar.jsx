import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Files,
  Upload,
  MessageSquare,
  History,
  Settings,
  Brain,
  LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const links = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'My Documents', path: '/documents', icon: Files },
  { name: 'Upload Document', path: '/upload', icon: Upload },
  { name: 'AI Chat', path: '/chat', icon: MessageSquare },
  { name: 'History', path: '/history', icon: History },
  { name: 'Settings', path: '/settings', icon: Settings }
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const initial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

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

      <div className="sidebar-profile" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 11, alignItems: 'center', minWidth: 0 }}>
          <div className="avatar">{initial}</div>
          <div style={{ minWidth: 0 }}>
            <b style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name || 'User Account'}
            </b>
            <p style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.email || 'Free Plan'}
            </p>
          </div>
        </div>

        <button
          className="icon-btn"
          title="Sign out"
          onClick={logout}
          aria-label="Sign out"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
