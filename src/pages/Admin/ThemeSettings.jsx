import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Palette,
  Upload,
  Save,
  CheckCircle2,
  Eye,
  RotateCcw,
  Sparkles,
  Layers,
  HelpCircle
} from 'lucide-react';

export default function ThemeSettings({ initialCampaignId }) {
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState(initialCampaignId || 'global');
  const [defaultTheme, setDefaultTheme] = useState(null);
  const [isCustomForSelected, setIsCustomForSelected] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form Fields
  const [backgroundImage, setBackgroundImage] = useState('/assets/stage_continental_xmas.jpg');
  const [logoUrl, setLogoUrl] = useState('/assets/ContinentalLogo.png');
  const [centerLogoUrl, setCenterLogoUrl] = useState('/assets/ContinentalLogo.png');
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

  const applyThemeToForm = (data) => {
    if (!data) return;
    setBackgroundImage(data.backgroundImage || '/assets/stage_continental_xmas.jpg');
    setLogoUrl(data.logoUrl || '/assets/ContinentalLogo.png');
    setCenterLogoUrl(data.centerLogoUrl || '/assets/ContinentalLogo.png');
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
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const [globalThemeData, allCampaigns] = await Promise.all([
        api.getTheme(),
        api.getCampaigns()
      ]);

      setDefaultTheme(globalThemeData);
      setCampaigns(allCampaigns);

      const targetCampId = (initialCampaignId && allCampaigns.some(c => c.id === initialCampaignId))
        ? initialCampaignId 
        : 'global';
      
      setSelectedCampaignId(targetCampId);

      if (targetCampId === 'global') {
        applyThemeToForm(globalThemeData);
        setIsCustomForSelected(false);
      } else {
        const camp = allCampaigns.find(c => c.id === targetCampId);
        if (camp && camp.theme) {
          applyThemeToForm({ ...globalThemeData, ...camp.theme });
          setIsCustomForSelected(true);
        } else {
          // AUTOMATICALLY APPLY DEFAULT!
          applyThemeToForm(globalThemeData);
          setIsCustomForSelected(false);
        }
      }
    } catch (err) {
      console.error('Failed to load theme data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCampaignSelect = (campId) => {
    setSelectedCampaignId(campId);
    if (campId === 'global') {
      applyThemeToForm(defaultTheme);
      setIsCustomForSelected(false);
    } else {
      const camp = campaigns.find(c => c.id === campId);
      if (camp && camp.theme) {
        applyThemeToForm({ ...defaultTheme, ...camp.theme });
        setIsCustomForSelected(true);
      } else {
        // AUTOMATICALLY APPLY DEFAULT!
        applyThemeToForm(defaultTheme);
        setIsCustomForSelected(false);
      }
    }
  };

  const handleApplyMasterDefault = () => {
    if (!defaultTheme) return;
    applyThemeToForm(defaultTheme);
    setIsCustomForSelected(false);
  };

  const handleFileUpload = async (field, file) => {
    if (!file) return;
    try {
      const res = await api.uploadFile(file);
      if (field === 'background') setBackgroundImage(res.url);
      if (field === 'logo') setLogoUrl(res.url);
      if (field === 'centerLogo') setCenterLogoUrl(res.url);
      if (selectedCampaignId !== 'global') {
        setIsCustomForSelected(true);
      }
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

      if (selectedCampaignId === 'global') {
        const updated = await api.updateTheme(payload);
        setDefaultTheme(updated);
      } else {
        await api.updateCampaignTheme(selectedCampaignId, payload);
        setIsCustomForSelected(true);
        // Refresh local campaigns list
        const updatedCamps = await api.getCampaigns();
        setCampaigns(updatedCamps);
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert(`Failed to save visuals: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRevertCampaignToDefault = async () => {
    if (selectedCampaignId === 'global') return;
    if (!confirm('Revert this campaign to strictly use the Global Master Default branding?')) return;
    try {
      setSaving(true);
      await api.updateCampaignTheme(selectedCampaignId, { resetToDefault: true });
      applyThemeToForm(defaultTheme);
      setIsCustomForSelected(false);
      const updatedCamps = await api.getCampaigns();
      setCampaigns(updatedCamps);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert(`Revert failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div style={{ color: '#FFB800', padding: '40px' }}>Loading Visual Settings...</div>;
  }

  // Active campaign & gifts for dynamic live screen preview
  const currentCamp = campaigns.find(c => c.id === selectedCampaignId);
  const activeGifts = (currentCamp?.gifts && currentCamp.gifts.length > 0)
    ? [...currentCamp.gifts].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0))
    : [
        { color: '#003882' }, { color: '#00173D' }, { color: '#E30613' }, { color: '#FFB800' },
        { color: '#00509E' }, { color: '#00838F' }, { color: '#002F6C' }, { color: '#E30613' }
      ];

  const sliceAngle = 360 / activeGifts.length;
  const conicGradientString = activeGifts.map((g, i) => `${g.color || '#003882'} ${i * sliceAngle}deg ${(i + 1) * sliceAngle}deg`).join(', ');

  return (
    <div>
      {/* Top Header */}
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Visuals & Branding Customization</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            Customize stage backgrounds, brand logos, center hub emblems, and wheel colors per promotion campaign
          </p>
        </div>

        <button onClick={handleSave} disabled={saving} className="admin-btn admin-btn-primary">
          <Save size={16} /> {saving ? 'Saving...' : (selectedCampaignId === 'global' ? 'Save Global Default' : 'Save Campaign Visuals')}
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
          <strong>
            {selectedCampaignId === 'global' 
              ? 'Global master default branding updated successfully!' 
              : `Branding for "${currentCamp?.name || selectedCampaignId}" updated successfully!`}
          </strong>
        </div>
      )}

      {/* Campaign Selector Bar with Auto-Defaulting Badge */}
      <div className="admin-card" style={{ marginBottom: '24px', border: '1px solid rgba(255, 184, 0, 0.4)', background: 'linear-gradient(180deg, rgba(0, 31, 77, 0.7) 0%, rgba(0, 23, 61, 0.9) 100%)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <label style={{ fontSize: '0.88rem', fontWeight: '800', color: '#FFB800', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Palette size={18} /> Customize Visuals For:
            </label>
            <select
              value={selectedCampaignId}
              onChange={(e) => handleCampaignSelect(e.target.value)}
              className="admin-select"
              style={{ minWidth: '300px', fontWeight: '700', fontSize: '0.9rem', borderColor: '#FFB800', color: '#FFB800', background: '#001E4D' }}
            >
              <option value="global">🌐 Master Default Branding (Fallback for all campaigns)</option>
              <optgroup label="Campaign Specific Visuals">
                {campaigns.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.theme ? '🎨 (Customized)' : '✨ (Automatically Uses Default)'}
                  </option>
                ))}
              </optgroup>
            </select>

            {selectedCampaignId !== 'global' && (
              <span style={{
                fontSize: '0.78rem',
                padding: '4px 12px',
                borderRadius: '999px',
                background: isCustomForSelected ? 'rgba(0, 229, 255, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                border: `1px solid ${isCustomForSelected ? '#00E5FF' : '#10B981'}`,
                color: isCustomForSelected ? '#00E5FF' : '#10B981',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                {isCustomForSelected ? '🎨 Custom Visuals Active' : '✨ Automatically Using Default Continental Branding'}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            {selectedCampaignId !== 'global' && (
              <>
                <button
                  type="button"
                  onClick={handleApplyMasterDefault}
                  className="admin-btn"
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    color: '#FFB800',
                    border: '1px solid rgba(255, 184, 0, 0.4)',
                    fontSize: '0.8rem',
                    fontWeight: '700'
                  }}
                  title="Copy standard Continental master default stage & logos into this campaign"
                >
                  <RotateCcw size={14} /> Reset Form to Default
                </button>
                {isCustomForSelected && (
                  <button
                    type="button"
                    onClick={handleRevertCampaignToDefault}
                    className="admin-btn admin-btn-danger"
                    style={{ fontSize: '0.8rem', padding: '6px 12px' }}
                    title="Remove custom theme so this campaign follows global master default automatically"
                  >
                    Revert to Auto-Default
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="theme-settings-grid">
        {/* Left Column: Image Uploads & Color Settings */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* 1. Game Stage Background Image */}
          <div className="admin-card">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '8px' }}>
              1. Game Stage Background Image
            </h3>
            <p style={{ color: '#94A3B8', fontSize: '0.82rem', marginBottom: '14px' }}>
              High-resolution stage background rendered behind the lucky wheel during game play.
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
                  onChange={(e) => {
                    setBackgroundImage(e.target.value);
                    if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                  }}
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
                    onClick={() => {
                      setBackgroundImage('/assets/stage_continental_xmas.jpg');
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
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
              Displayed at the top of the game screen with glowing stage light aura effect.
            </p>

            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{
                width: '140px',
                height: '80px',
                background: 'rgba(0, 23, 61, 0.8)',
                borderRadius: '8px',
                border: '2px solid rgba(255,184,0,0.5)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                padding: '8px'
              }}>
                <img
                  src={logoUrl}
                  alt="Brand logo"
                  style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="text"
                  value={logoUrl}
                  onChange={(e) => {
                    setLogoUrl(e.target.value);
                    if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                  }}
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
                    onClick={() => {
                      setLogoUrl('/assets/ContinentalLogo.png');
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
                    className="admin-btn"
                    style={{ fontSize: '0.8rem', padding: '6px 12px', background: 'rgba(255,255,255,0.08)', color: '#CBD5E1' }}
                  >
                    Reset to Continental Logo
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Wheel Center Hub Emblem Logo */}
          <div className="admin-card">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '8px' }}>
              3. Wheel Center Hub Emblem Logo
            </h3>
            <p style={{ color: '#94A3B8', fontSize: '0.82rem', marginBottom: '14px' }}>
              Emblem affixed to the center brass circle hub of the spinning wheel.
            </p>

            <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{
                width: '70px',
                height: '70px',
                borderRadius: '50%',
                background: '#00173D',
                border: '3px solid #FFB800',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                padding: '10px'
              }}>
                <img
                  src={centerLogoUrl}
                  alt="Center emblem"
                  style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="text"
                  value={centerLogoUrl}
                  onChange={(e) => {
                    setCenterLogoUrl(e.target.value);
                    if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                  }}
                  className="admin-input"
                  placeholder="Emblem URL or upload"
                />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <label className="admin-btn admin-btn-gold" style={{ fontSize: '0.8rem', padding: '6px 12px', cursor: 'pointer' }}>
                    <Upload size={14} /> Upload Center Emblem
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleFileUpload('centerLogo', e.target.files[0])}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setCenterLogoUrl('/assets/ContinentalLogo.png');
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
                    className="admin-btn"
                    style={{ fontSize: '0.8rem', padding: '6px 12px', background: 'rgba(255,255,255,0.08)', color: '#CBD5E1' }}
                  >
                    Reset to Default Emblem
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4. Color Palette & Wheel Trim */}
          <div className="admin-card">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF', marginBottom: '8px' }}>
              4. Wheel Border, Pointers & Trim
            </h3>
            <p style={{ color: '#94A3B8', fontSize: '0.82rem', marginBottom: '16px' }}>
              Configure bezel accents, pointer arrow color, and aura glows.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: '4px' }}>
                  Wheel Brass Rim Border
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={wheelBorderColor}
                    onChange={(e) => {
                      setWheelBorderColor(e.target.value);
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
                    style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    value={wheelBorderColor}
                    onChange={(e) => {
                      setWheelBorderColor(e.target.value);
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
                    className="admin-input"
                    style={{ fontSize: '0.85rem', padding: '6px 10px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: '4px' }}>
                  Top Pointer Arrow Color
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={wheelArrowColor}
                    onChange={(e) => {
                      setWheelArrowColor(e.target.value);
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
                    style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    value={wheelArrowColor}
                    onChange={(e) => {
                      setWheelArrowColor(e.target.value);
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
                    className="admin-input"
                    style={{ fontSize: '0.85rem', padding: '6px 10px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: '4px' }}>
                  Stage Logo Aura Glow
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={logoGlowColor}
                    onChange={(e) => {
                      setLogoGlowColor(e.target.value);
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
                    style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    value={logoGlowColor}
                    onChange={(e) => {
                      setLogoGlowColor(e.target.value);
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
                    className="admin-input"
                    style={{ fontSize: '0.85rem', padding: '6px 10px' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#94A3B8', marginBottom: '4px' }}>
                  Primary Blue Hue
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => {
                      setPrimaryColor(e.target.value);
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
                    style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    value={primaryColor}
                    onChange={(e) => {
                      setPrimaryColor(e.target.value);
                      if (selectedCampaignId !== 'global') setIsCustomForSelected(true);
                    }}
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Eye size={18} color="#FFB800" />
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', color: '#FFFFFF' }}>
                  Live Screen Preview
                </h3>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#FFB800', background: 'rgba(255, 184, 0, 0.15)', padding: '2px 8px', borderRadius: '4px', fontWeight: '700' }}>
                {selectedCampaignId === 'global' ? 'Global Default' : (currentCamp?.name || 'Selected Campaign')}
              </span>
            </div>

            <div
              style={{
                width: '100%',
                height: '380px',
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

              {/* Mini Wheel Preview with Actual Slices */}
              <div style={{
                position: 'relative',
                zIndex: 2,
                width: '170px',
                height: '170px',
                borderRadius: '50%',
                border: `6px solid ${wheelBorderColor}`,
                background: conicGradientString,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                boxShadow: '0 8px 24px rgba(0,0,0,0.6)'
              }}>
                {/* Pointer Arrow */}
                <div style={{
                  position: 'absolute',
                  top: '-14px',
                  width: '0',
                  height: '0',
                  borderLeft: '10px solid transparent',
                  borderRight: '10px solid transparent',
                  borderTop: `18px solid ${wheelArrowColor}`,
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
                }} />

                {/* Center Hub */}
                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '50%',
                  background: '#00173D',
                  border: `2px solid ${wheelBorderColor}`,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}>
                  <img src={centerLogoUrl} alt="Emblem" style={{ height: '24px', maxWidth: '24px', objectFit: 'contain' }} />
                </div>
              </div>

              <div style={{ position: 'relative', zIndex: 2, textAlign: 'center', fontSize: '0.72rem', color: '#CBD5E1', background: 'rgba(0, 23, 61, 0.7)', padding: '4px 10px', borderRadius: '6px' }}>
                {activeGifts.length} Slots • {selectedCampaignId === 'global' ? 'Default Continental Slices' : `${currentCamp?.name} Slices`}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
