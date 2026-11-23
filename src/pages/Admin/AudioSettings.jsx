import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { sounds } from '../../components/SoundManager';
import { Volume2, Upload, Play, CheckCircle2, Save } from 'lucide-react';

export default function AudioSettings() {
  const [theme, setTheme] = useState(null);
  const [spinAudioUrl, setSpinAudioUrl] = useState('');
  const [wonAudioUrl, setWonAudioUrl] = useState('');
  const [loseAudioUrl, setLoseAudioUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const loadTheme = async () => {
    try {
      setLoading(true);
      const data = await api.getTheme();
      setTheme(data);
      setSpinAudioUrl(data.spinAudioUrl || '');
      setWonAudioUrl(data.wonAudioUrl || '');
      setLoseAudioUrl(data.loseAudioUrl || '');
    } catch (err) {
      console.error('Failed to load audio settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTheme();
  }, []);

  const handleAudioUpload = async (key, file) => {
    if (!file) return;
    try {
      const res = await api.uploadFile(file);
      if (key === 'spin') setSpinAudioUrl(res.url);
      if (key === 'won') setWonAudioUrl(res.url);
      if (key === 'lose') setLoseAudioUrl(res.url);
    } catch (err) {
      alert(`Audio upload failed: ${err.message}`);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      await api.updateTheme({
        spinAudioUrl,
        wonAudioUrl,
        loseAudioUrl
      });
      setSaveSuccess(true);
      sounds.configureCustomAudio(spinAudioUrl, wonAudioUrl, loseAudioUrl);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ color: '#FFB800', padding: '40px' }}>Loading Audio Configuration...</div>;
  }

  const audioCards = [
    {
      key: 'spin',
      title: 'Spinning Wheel Ratchet / Loop Sound',
      hint: 'Plays while the wheel rotates during the 5-second deceleration.',
      url: spinAudioUrl,
      setUrl: setSpinAudioUrl,
      testFn: () => {
        sounds.startSpin();
        setTimeout(() => sounds.stopSpin(), 2500);
      }
    },
    {
      key: 'won',
      title: 'Prize Winner Celebration Fanfare',
      hint: 'Plays when the wheel lands on an available real gift slice.',
      url: wonAudioUrl,
      setUrl: setWonAudioUrl,
      testFn: () => sounds.playWin()
    },
    {
      key: 'lose',
      title: 'Try Again / Non-Prize Audio',
      hint: 'Plays when the wheel lands on a Try Again or Better Luck Next Time slice.',
      url: loseAudioUrl,
      setUrl: setLoseAudioUrl,
      testFn: () => sounds.playLose()
    }
  ];

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Audio & Sound FX Configuration</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            Configure custom MP3/WAV audio tracks or utilize the built-in high-fidelity Web Audio synthesizers
          </p>
        </div>

        <button onClick={handleSave} disabled={saving} className="admin-btn admin-btn-primary">
          <Save size={16} /> {saving ? 'Saving...' : 'Save Audio Settings'}
        </button>
      </div>

      {saveSuccess && (
        <div style={{
          background: 'rgba(16, 185, 129, 0.2)',
          border: '1px solid #10B981',
          color: '#10B981',
          padding: '12px 18px',
          borderRadius: '10px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <CheckCircle2 size={18} />
          <strong>Audio tracks and sound settings saved successfully!</strong>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {audioCards.map((card) => (
          <div key={card.key} className="admin-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Volume2 size={20} color="#FFB800" />
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', color: '#FFFFFF' }}>
                  {card.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={card.testFn}
                className="admin-btn admin-btn-gold"
                style={{ fontSize: '0.8rem', padding: '6px 14px' }}
              >
                <Play size={14} fill="#071638" /> Test Sound FX
              </button>
            </div>

            <p style={{ color: '#94A3B8', fontSize: '0.85rem', marginBottom: '14px' }}>
              {card.hint}
            </p>

            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <input
                type="text"
                value={card.url}
                onChange={(e) => card.setUrl(e.target.value)}
                placeholder="Custom audio URL or leave empty to use built-in synthesizer"
                className="admin-input"
                style={{ flex: 1 }}
              />

              <label className="admin-btn admin-btn-primary" style={{ fontSize: '0.85rem', cursor: 'pointer', flexShrink: 0 }}>
                <Upload size={14} /> Upload Audio File (.mp3, .wav)
                <input
                  type="file"
                  accept="audio/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleAudioUpload(card.key, e.target.files[0])}
                />
              </label>

              {card.url && (
                <button
                  type="button"
                  onClick={() => card.setUrl('')}
                  className="admin-btn"
                  style={{ background: 'rgba(255,255,255,0.08)', color: '#CBD5E1', fontSize: '0.8rem' }}
                >
                  Use Synthesizer Default
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
