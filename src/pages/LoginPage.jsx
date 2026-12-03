import React, { useState } from 'react';
import { api } from '../services/api';
import { Lock, User, ArrowRight } from 'lucide-react';

export default function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login(username, password);
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
      onLoginSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="app-container"
      style={{
        backgroundImage: 'url(/assets/stage_continental_xmas.jpg)',
        justifyContent: 'center',
        alignItems: 'center'
      }}
    >
      <div className="stage-vignette-overlay" />

      <div
        className="winner-modal-card animate-scale-up"
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '440px',
          padding: '40px 32px'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <img
            src="/assets/ContinentalLogo.png"
            alt="Continental"
            style={{
              height: '72px',
              objectFit: 'contain',
              background: '#FFFFFF',
              padding: '8px 14px',
              borderRadius: '12px'
            }}
          />
          <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.8rem', color: '#FFB800', marginTop: '12px' }}>
            LUCKY WHEELER PORTAL
          </h2>
          <p style={{ color: '#94A3B8', fontSize: '0.88rem' }}>
            Continental Raffle &amp; Staff Engagement System
          </p>
        </div>

        {error && (
          <div style={{
            background: 'rgba(230, 28, 36, 0.2)',
            border: '1px solid #E61C24',
            color: '#FF8A8A',
            padding: '10px 14px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '0.85rem'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', color: '#CBD5E1', marginBottom: '6px', textAlign: 'left' }}>
              Username
            </label>
            <div style={{ position: 'relative' }}>
              <User size={18} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
              <input
                type="text"
                className="admin-input"
                style={{ paddingLeft: '40px' }}
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', color: '#CBD5E1', marginBottom: '6px', textAlign: 'left' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
              <input
                type="password"
                className="admin-input"
                style={{ paddingLeft: '40px' }}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="claim-btn"
            style={{ marginTop: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
          >
            {loading ? 'AUTHENTICATING...' : 'SIGN IN TO SYSTEM'}
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
