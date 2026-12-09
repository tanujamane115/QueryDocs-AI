
import { useEffect, useState } from 'react';
import {
  User,
  Bell,
  Palette,
  HardDrive,
  Info,
  Sun,
  Moon,
  Files
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Setting() {
  const [notifications, setNotifications] = useState(() => {
    return localStorage.getItem('documind-notifications') !== 'false';
  });

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('documind-theme') || 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('documind-theme', theme);
  }, [theme]);

  const toggleNotifications = (checked) => {
    setNotifications(checked);
    localStorage.setItem('documind-notifications', String(checked));
  };

  return (
    <div className="page-container settings-page">
      <h1 className="page-heading">Settings</h1>
      <p className="muted">Manage your DocuMind AI preferences.</p>

      <div className="settings-grid">

        <section className="card settings-card">
          <div className="settings-title">
            <User size={21} />
            <div>
              <h3>Profile</h3>
              <p>Account information</p>
            </div>
          </div>

          <div className="settings-detail">
            <div className="avatar">U</div>
            <div>
              <h4>User Account</h4>
              <p className="muted">DocuMind AI User</p>
            </div>
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-title">
            <Bell size={21} />
            <div>
              <h3>Notifications</h3>
              <p>Manage your notification preferences</p>
            </div>
          </div>

          <div className="settings-option">
            <div>
              <h4>Enable notifications</h4>
              <p className="muted">Save your notification preference</p>
            </div>

            <label className="settings-switch">
              <input
                type="checkbox"
                checked={notifications}
                onChange={(e) => toggleNotifications(e.target.checked)}
              />
              <span className="switch-slider"></span>
            </label>
          </div>

          <p className="settings-note">
            Preference: {notifications ? 'Enabled' : 'Disabled'}
          </p>
        </section>

        <section className="card settings-card">
          <div className="settings-title">
            <Palette size={21} />
            <div>
              <h3>Appearance</h3>
              <p>Choose your preferred theme</p>
            </div>
          </div>

          <div className="theme-options">
            <button
              className={`theme-button ${theme === 'light' ? 'selected' : ''}`}
              onClick={() => setTheme('light')}
            >
              <Sun size={19} />
              <span>Light</span>
            </button>

            <button
              className={`theme-button ${theme === 'dark' ? 'selected' : ''}`}
              onClick={() => setTheme('dark')}
            >
              <Moon size={19} />
              <span>Dark</span>
            </button>
          </div>

          <p className="settings-note">
            Current theme: {theme === 'light' ? 'Warm Ivory' : 'Dark'}
          </p>
        </section>

        <section className="card settings-card">
          <div className="settings-title">
            <HardDrive size={21} />
            <div>
              <h3>Document Storage</h3>
              <p>Manage your uploaded documents</p>
            </div>
          </div>

          <div className="settings-option">
            <div>
              <h4>My Documents</h4>
              <p className="muted">View, download or delete saved PDFs</p>
            </div>

            <Link to="/documents" className="settings-link">
              <Files size={17} />
              View
            </Link>
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-title">
            <Info size={21} />
            <div>
              <h3>About DocuMind AI</h3>
              <p>Project information</p>
            </div>
          </div>

          <h4>DocuMind AI</h4>
          <p className="muted settings-about">
            An AI-powered document assistant that helps users upload,
            summarize and interact with PDF documents.
          </p>
          <span className="version-label">Version 1.0.0</span>
        </section>

      </div>
    </div>
  );
}
