import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, LogIn, UserPlus, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Authentication failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      background: 'var(--bg)',
      padding: 20
    }}>
      <div className="card" style={{ width: '100%', maxWidth: 420, padding: 32 }}>
        <div className="brand" style={{ marginBottom: 20, paddingLeft: 0 }}>
          <Brain size={28} />
          <span>QueryDocs <b>AI</b></span>
        </div>

        <h2 style={{ fontSize: 22, marginBottom: 6 }}>
          {isRegister ? 'Create your account' : 'Welcome back'}
        </h2>
        <p className="muted" style={{ marginBottom: 22 }}>
          {isRegister
            ? 'Sign up to upload, index, and chat with your PDFs.'
            : 'Sign in to access your private document workspace.'}
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          {isRegister && (
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                required
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'white'
                }}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: 'white'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'}
              required
              minLength={isRegister ? 8 : 1}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: 'white'
              }}
            />
          </div>

          {error && (
            <p className="error-message" style={{ marginTop: 4 }}>{error}</p>
          )}

          <button
            type="submit"
            className="primary-btn"
            disabled={loading}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              marginTop: 6
            }}
          >
            {loading ? (
              <>
                <LoaderCircle size={17} />
                {isRegister ? 'Creating account...' : 'Signing in...'}
              </>
            ) : isRegister ? (
              <>
                <UserPlus size={17} />
                Create Account
              </>
            ) : (
              <>
                <LogIn size={17} />
                Sign In
              </>
            )}
          </button>
        </form>

        <div style={{ marginTop: 20, textAlign: 'center', fontSize: 14 }}>
          <span className="muted">
            {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          </span>
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--primary)',
              fontWeight: 600,
              textDecoration: 'underline'
            }}
          >
            {isRegister ? 'Sign In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}
