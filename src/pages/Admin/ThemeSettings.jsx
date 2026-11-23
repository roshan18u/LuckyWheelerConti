import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Palette,
  Upload,
  Save,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Sparkles
} from 'lucide-react';

export default function ThemeSettings() {
  const [theme, setTheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form Fields
  const [backgroundImage, setBackgroundImage] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [centerLogoUrl, setCenterLogoUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#003882');
  const [primaryDarkColor, setPrimaryDarkColor] = useState('#00173D');
  const [accentColor, setAccentColor] = useState('#E30613');
  const [wheelBorderColor, setWheelBorderColor] = useState('#FFB800');
  const [wheelArrowColor, setWheelArrowColor] = useState('#E30613');
  const [logoGlowColor, setLogoGlowColor] = useState('#00E5FF');
  const [segmentStrokeColor, setSegmentStrokeColor] = useState('#FFFFFF');
  const [segmentStrokeWidth, setSegmentStrokeWidth] = useState(3);
  const [enableSeparationLine, setEnableSeparationLine] = useState(true);
  const [hideLogo, setHideLogo] = useState(false);

  const loadTheme = async () => {
    try {
      setLoading(true);
      const data = await api.getTheme();
      setTheme(data);
      setBackgroundImage(data.backgroundImage || '/assets/stage_anchor.jpeg');
      setLogoUrl(data.logoUrl || '/assets/AnchorLogo.png');
      setCenterLogoUrl(data.centerLogoUrl || '/assets/AnchorLogo.png');
      setPrimaryColor(data.primaryColor || '#003882');
      setPrimaryDarkColor(data.primaryDarkColor || '#00173D');
      setAccentColor(data.accentColor || '#E30613');
      setWheelBorderColor(data.wheelBorderColor || '#FFB800');
      setWheelArrowColor(data.wheelArrowColor || '#E30613');
      setLogoGlowColor(data.logoGlowColor || '#00E5FF');
      setSegmentStrokeColor(data.segmentStrokeColor || '#FFFFFF');
      setSegmentStrokeWidth(data.segmentStrokeWidth || 3);
      setEnableSeparationLine(data.enableSeparationLine !== false);
      setHideLogo(!!data.hideLogo);
    } catch (err) {
      console.error('Failed to load theme:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTheme();
  }, []);

  const handleFileUpload = async (field, file) => {
    if (!file) return;
    try {
      const res = await api.uploadFile(file);
      if (field === 'background') setBackgroundImage(res.url);
      if (field === 'logo') setLogoUrl(res.url);
      if (field === 'centerLogo') setCenterLogoUrl(res.url);
    } catch (err) {
      alert(`File upload failed: ${err.message}`);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      const payload = {
        backgroundImage,
        logoUrl,
        centerLogoUrl,
        primaryColor,
        primaryDarkColor,
        accentColor,
        wheelBorderColor,
        wheelArrowColor,
        logoGlowColor,
        segmentStrokeColor,
        segmentStrokeWidth: Number(segmentStrokeWidth),
        enableSeparationLine,
        hideLogo
      };
      await api.updateTheme(payload);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert(`Failed to save theme: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ color: '#FFB800', padding: '40px' }}>Loading Visual Settings...</div>;
  }

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Visuals & Branding Customization</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            Customize Anchor game page display images, brand logos, center hub emblems, and color palette
          </p>
        </div>

        <button onClick={handleSave} disabled={saving} className="admin-btn admin-btn-primary">
          <Save size={16} /> {saving ? 'Saving...' : 'Save Visuals'}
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
          <strong>Visual branding and display images updated successfully!</strong>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }}>
        {/* Left Column: Image Uploads & Color Settings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* 1. Game Stage Background Image */}
          <div className="admin-card">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '8px' }}>
              1. Game Stage Background Image
            </h3>
            <p style={{ color: '#94A3B8', fontSize: '0.82rem', marginBottom: '14px' }}>
              This high-resolution background image appears behind the wheel on the game screen.
            </p>

            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <img
                src={backgroundImage}
                alt="Background preview"
                style={{
                  width: '140px',
                  height: '80px',
                  objectFit: 'cover',
                  borderRadius: '8px',
                  border: '2px solid rgba(255,184,0,0.5)'
                }}
              />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="text"
                  value={backgroundImage}
                  onChange={(e) => setBackgroundImage(e.target.value)}
                  className="admin-input"
                  placeholder="Image URL or upload"
                />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <label className="admin-btn admin-btn-gold" style={{ fontSize: '0.8rem', padding: '6px 12px', cursor: 'pointer' }}>
                    <Upload size={14} /> Upload New Background
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleFileUpload('background', e.target.files[0])}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setBackgroundImage('/assets/stage_anchor.jpeg')}
                    className="admin-btn"
                    style={{ fontSize: '0.8rem', padding: '6px 12px', background: 'rgba(255,255,255,0.08)', color: '#CBD5E1' }}
                  >
                    Reset to Default Stage
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Brand Header Logo Image */}
          <div className="admin-card">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '8px' }}>
              2. Brand Header Logo Image
            </h3>
            <p style={{ color: '#94A3B8', fontSize: '0.82rem', marginBottom: '14px' }}>
              Displayed at the top of the game screen with glowing aura effect.
            </p>

            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{
                background: '#00173D',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '140px',
                height: '80px'
              }}>
                <img
                  src={logoUrl}
                  alt="Logo preview"
                  style={{ maxHeight: '60px', maxWidth: '120px', objectFit: 'contain' }}
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  className="admin-input"
                  placeholder="Logo URL or upload"
                />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <label className="admin-btn admin-btn-gold" style={{ fontSize: '0.8rem', padding: '6px 12px', cursor: 'pointer' }}>
                    <Upload size={14} /> Upload Brand Logo
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleFileUpload('logo', e.target.files[0])}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setLogoUrl('/assets/AnchorLogo.png')}
                    className="admin-btn"
                    style={{ fontSize: '0.8rem', padding: '6px 12px', background: 'rgba(255,255,255,0.08)', color: '#CBD5E1' }}
                  >
                    Reset to Anchor Logo
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Center Hub Wheel Logo Image */}
          <div className="admin-card">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '8px' }}>
              3. Wheel Center Hub Emblem Logo
            </h3>
            <p style={{ color: '#94A3B8', fontSize: '0.82rem', marginBottom: '14px' }}>
              Displayed in the center circle hub of the spinning lucky wheel.
            </p>

            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{
                background: '#00173D',
                padding: '10px',
                borderRadius: '50%',
                border: '2px solid #FFB800',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '80px',
                height: '80px'
              }}>
                <img
                  src={centerLogoUrl}
                  alt="Center logo preview"
                  style={{ maxHeight: '50px', maxWidth: '50px', objectFit: 'contain' }}
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="text"
                  value={centerLogoUrl}
                  onChange={(e) => setCenterLogoUrl(e.target.value)}
                  className="admin-input"
                  placeholder="Center Emblem URL or upload"
                />
                <label className="admin-btn admin-btn-gold" style={{ fontSize: '0.8rem', padding: '6px 12px', cursor: 'pointer', width: 'fit-content' }}>
                  <Upload size={14} /> Upload Center Emblem
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileUpload('centerLogo', e.target.files[0])}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* 4. Brand Color Palette */}
          <div className="admin-card">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '16px' }}>
              4. Brand Colors & Wheel Styling
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: '4px' }}>
                  Wheel Outer Border Ring
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={wheelBorderColor}
                    onChange={(e) => setWheelBorderColor(e.target.value)}
                    style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    value={wheelBorderColor}
                    onChange={(e) => setWheelBorderColor(e.target.value)}
                    className="admin-input"
                    style={{ fontSize: '0.85rem', padding: '6px 10px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: '4px' }}>
                  Top Indicator Arrow
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={wheelArrowColor}
                    onChange={(e) => setWheelArrowColor(e.target.value)}
                    style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    value={wheelArrowColor}
                    onChange={(e) => setWheelArrowColor(e.target.value)}
                    className="admin-input"
                    style={{ fontSize: '0.85rem', padding: '6px 10px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: '4px' }}>
                  Primary Anchor Blue
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="admin-input"
                    style={{ fontSize: '0.85rem', padding: '6px 10px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: '4px' }}>
                  Anchor Red Accent
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="admin-input"
                    style={{ fontSize: '0.85rem', padding: '6px 10px' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Mockup Preview */}
        <div>
          <div className="admin-card" style={{ position: 'sticky', top: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Eye size={18} color="#FFB800" />
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF' }}>
                Live Screen Preview
              </h3>
            </div>

            <div
              style={{
                width: '100%',
                height: '360px',
                borderRadius: '16px',
                backgroundImage: `url(${backgroundImage})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px',
                border: '2px solid rgba(255, 184, 0, 0.4)',
                boxShadow: '0 12px 30px rgba(0,0,0,0.5)'
              }}
            >
              {/* Vignette */}
              <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle, rgba(0,31,77,0.2) 0%, rgba(0,10,30,0.85) 100%)' }} />

              {/* Logo Preview */}
              <div style={{ position: 'relative', zIndex: 2, filter: `drop-shadow(0 0 12px ${logoGlowColor})` }}>
                <img src={logoUrl} alt="Logo" style={{ height: '38px', objectFit: 'contain' }} />
              </div>

              {/* Mini Wheel Preview */}
              <div style={{
                position: 'relative',
                zIndex: 2,
                width: '160px',
                height: '160px',
                borderRadius: '50%',
                border: `6px solid ${wheelBorderColor}`,
                background: 'conic-gradient(#003882 0deg 45deg, #00173D 45deg 90deg, #E30613 90deg 135deg, #FFB800 135deg 180deg, #00509E 180deg 225deg, #00838F 225deg 270deg, #002F6C 270deg 315deg, #E30613 315deg 360deg)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                boxShadow: '0 8px 20px rgba(0,0,0,0.6)'
              }}>
                <div style={{
                  position: 'absolute',
                  top: '-12px',
                  width: '0',
                  height: '0',
                  borderLeft: '10px solid transparent',
                  borderRight: '10px solid transparent',
                  borderTop: `18px solid ${wheelArrowColor}`,
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
                }} />

                <div style={{
                  width: '45px',
                  height: '45px',
                  borderRadius: '50%',
                  background: '#00173D',
                  border: `2px solid ${wheelBorderColor}`,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}>
                  <img src={centerLogoUrl} alt="Emblem" style={{ height: '22px', maxWidth: '22px', objectFit: 'contain' }} />
                </div>
              </div>

              <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', fontSize: '0.72rem', color: '#CBD5E1' }}>
                Preview Mode • Actual canvas will render with full physics and high resolution
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
