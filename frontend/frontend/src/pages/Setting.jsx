import { useState } from 'react';
import { User, Bell, Palette } from 'lucide-react';

export default function Setting() {
  const [notifications, setNotifications] = useState(true);

  return (
    <div className="page-container">
      <h2>Settings</h2>
      <p className="muted">Manage your DocuMind AI preferences.</p>

      <div className="card" style={{ padding: 25, marginTop: 20 }}>
        <h3><User size={20} /> Profile</h3>
        <p>User Account</p>

        <hr />

        <h3><Bell size={20} /> Notifications</h3>
        <label>
          <input
            type="checkbox"
            checked={notifications}
            onChange={e => setNotifications(e.target.checked)}
          />
          Enable notifications
        </label>

        <hr />

        <h3><Palette size={20} /> Appearance</h3>
        <p>Warm ivory theme</p>
      </div>
    </div>
  );
}