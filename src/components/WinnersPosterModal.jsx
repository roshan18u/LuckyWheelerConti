import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Trophy, X, Download, Calendar, Gift, Sparkles, Loader2 } from 'lucide-react';

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}...`).width > maxWidth && last.length > 3) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last}...`;
  }
  return lines;
}

export default function WinnersPosterModal({
  isOpen,
  onClose,
  campaign
}) {
  const [dateFilter, setDateFilter] = useState(getTodayStr());
  const [winners, setWinners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const loadWinners = async (targetDate) => {
    if (!campaign?.id) return;
    setLoading(true);
    try {
      const scope = targetDate ? 'date' : 'all';
      const data = await api.getCampaignWinners(campaign.id, scope, targetDate);
      setWinners(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load winners:', err);
      setWinners([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && campaign?.id) {
      loadWinners(dateFilter);
    }
  }, [isOpen, campaign?.id, dateFilter]);

  if (!isOpen) return null;

  const formattedDateLabel = dateFilter
    ? new Date(`${dateFilter}T00:00:00`).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : 'All Promotion Dates';

  const handleDownloadPoster = async () => {
    if (winners.length === 0) {
      alert('No winners found for the selected date.');
      return;
    }

    setDownloading(true);
    try {
      const scale = 2;
      const width = 1200;
      const cols = winners.length === 1 ? 1 : winners.length > 12 ? 3 : 2;
      const rows = Math.ceil(winners.length / cols);

      const topWhiteBarH = 112;
      const heroH = 178;
      const padX = 48;
      const gridTop = topWhiteBarH + heroH + 34;
      const gapX = 24;
      const gapY = 20;
      const cardH = 148;
      const footerH = 92;
      const totalHeight = gridTop + rows * cardH + Math.max(0, rows - 1) * gapY + 40 + footerH;

      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = totalHeight * scale;
      const ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);

      // Load logo and all winner photos + gift images in parallel
      const logoSrc = campaign?.theme?.logoUrl || '/assets/ContinentalLogo.png';
      const [logoImg, winnerImgs, giftImgs] = await Promise.all([
        loadImage(logoSrc),
        Promise.all(winners.map(w => loadImage(w.employeePhoto))),
        Promise.all(winners.map(w => loadImage(w.giftImage)))
      ]);

      // 1. Background rich crimson gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, totalHeight);
      bgGrad.addColorStop(0, '#5C0606');
      bgGrad.addColorStop(0.5, '#3B0303');
      bgGrad.addColorStop(1, '#1A0202');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, totalHeight);

      // Subtle festive bokeh circles
      const bokehColors = ['rgba(255, 215, 0, 0.06)', 'rgba(227, 6, 19, 0.09)', 'rgba(255, 255, 255, 0.04)'];
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        const bx = ((i * 193) % (width - 80)) + 40;
        const by = topWhiteBarH + 60 + ((i * 257) % Math.max(200, totalHeight - topWhiteBarH - 100));
        const br = 24 + (i % 4) * 18;
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = bokehColors[i % bokehColors.length];
        ctx.fill();
      }

      // 2. Crisp Pearl-White Top Header Band for Continental Logo
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, topWhiteBarH);

      // Gold & Crimson trim line under white header
      const trimGrad = ctx.createLinearGradient(0, 0, width, 0);
      trimGrad.addColorStop(0, '#D97706');
      trimGrad.addColorStop(0.5, '#FFD700');
      trimGrad.addColorStop(1, '#D97706');
      ctx.fillStyle = trimGrad;
      ctx.fillRect(0, topWhiteBarH - 5, width, 5);

      if (logoImg) {
        const maxLogoH = 74;
        const ratio = logoImg.width / logoImg.height;
        const drawH = maxLogoH;
        const drawW = drawH * ratio;
        ctx.drawImage(logoImg, (width - drawW) / 2, (topWhiteBarH - 5 - drawH) / 2, drawW, drawH);
      } else {
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 30px Montserrat, Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CONTINENTAL INSURANCE', width / 2, 66);
      }

      // 3. Hero Banner
      const heroY = topWhiteBarH;
      ctx.textAlign = 'center';

      // Season's Greetings pill
      const pillW = 390;
      const pillH = 30;
      drawRoundedRect(ctx, (width - pillW) / 2, heroY + 22, pillW, pillH, 15);
      ctx.fillStyle = 'rgba(255, 184, 0, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 13px Montserrat, Arial, sans-serif';
      ctx.fillText("SEASON'S GREETINGS  •  OFFICIAL WINNERS", width / 2, heroY + 42);

      // Main Title
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 38px Outfit, Montserrat, Arial, sans-serif';
      const titleText = (campaign?.name || 'CONTINENTAL X-MAS CELEBRATION').toUpperCase();
      ctx.fillText(titleText, width / 2, heroY + 96);

      // Date & Winner Count Subheading
      ctx.fillStyle = '#FDE68A';
      ctx.font = '600 18px Montserrat, Arial, sans-serif';
      ctx.fillText(
        `${formattedDateLabel}   •   ${winners.length} Winner${winners.length === 1 ? '' : 's'}`,
        width / 2,
        heroY + 132
      );

      // Thin gold divider
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padX, heroY + heroH - 12);
      ctx.lineTo(width - padX, heroY + heroH - 12);
      ctx.stroke();

      // 4. Winner Cards Grid
      const cardW = cols === 1
        ? 640
        : (width - padX * 2 - gapX * (cols - 1)) / cols;

      winners.forEach((w, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const startX = cols === 1 ? (width - cardW) / 2 : padX + col * (cardW + gapX);
        const startY = gridTop + row * (cardH + gapY);

        // Card background
        drawRoundedRect(ctx, startX, startY, cardW, cardH, 16);
        const cardGrad = ctx.createLinearGradient(startX, startY, startX, startY + cardH);
        cardGrad.addColorStop(0, 'rgba(15, 23, 42, 0.9)');
        cardGrad.addColorStop(1, 'rgba(10, 15, 30, 0.96)');
        ctx.fillStyle = cardGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 184, 0, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Avatar circle
        const avatarR = 44;
        const avatarCx = startX + 24 + avatarR;
        const avatarCy = startY + cardH / 2;
        const wImg = winnerImgs[idx];

        ctx.save();
        ctx.beginPath();
        ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        if (wImg) {
          // Cover crop
          const imgRatio = wImg.width / wImg.height;
          let drawW = avatarR * 2;
          let drawH = avatarR * 2;
          if (imgRatio > 1) {
            drawW = drawH * imgRatio;
          } else {
            drawH = drawW / imgRatio;
          }
          ctx.drawImage(
            wImg,
            avatarCx - drawW / 2,
            avatarCy - drawH / 2,
            drawW,
            drawH
          );
        } else {
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(avatarCx - avatarR, avatarCy - avatarR, avatarR * 2, avatarR * 2);
          ctx.fillStyle = '#FFD700';
          ctx.font = 'bold 26px Outfit, Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const initials = (w.employeeName || w.epf || 'W')
            .split(/\s+/)
            .slice(0, 2)
            .map(p => p[0])
            .join('')
            .toUpperCase();
          ctx.fillText(initials, avatarCx, avatarCy);
        }
        ctx.restore();

        // Gold ring around avatar
        ctx.beginPath();
        ctx.arc(avatarCx, avatarCy, avatarR, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Text block to the right of avatar
        const textX = avatarCx + avatarR + 18;
        const textMaxW = cardW - (textX - startX) - 18;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        const displayName = w.employeeName || (w.epf ? `Staff EPF: ${w.epf}` : 'Staff Winner');
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${cols === 3 ? 16 : 19}px Outfit, Montserrat, Arial, sans-serif`;
        const nameLines = wrapText(ctx, displayName, textMaxW, 2);
        nameLines.forEach((line, li) => {
          ctx.fillText(line, textX, startY + 38 + li * 22);
        });

        const metaOffsetY = startY + 38 + (nameLines.length - 1) * 22 + 22;
        const metaParts = [
          w.epf ? `EPF: ${w.epf}` : '',
          [w.department, w.branch].filter(Boolean).join(' / ')
        ].filter(Boolean);
        ctx.fillStyle = '#38BDF8';
        ctx.font = `600 ${cols === 3 ? 12 : 13}px Montserrat, Arial, sans-serif`;
        const metaLine = wrapText(ctx, metaParts.join('  •  ') || 'Continental Staff', textMaxW, 1)[0] || '';
        ctx.fillText(metaLine, textX, metaOffsetY);

        // Gift badge pill
        const badgeY = Math.max(metaOffsetY + 14, startY + cardH - 44);
        const gImg = giftImgs[idx];
        const badgeTextX = gImg ? textX + 26 : textX + 10;
        ctx.font = `700 ${cols === 3 ? 12 : 13}px Montserrat, Arial, sans-serif`;
        const giftLabel = wrapText(ctx, w.giftName || 'Gift', textMaxW - (gImg ? 34 : 20), 1)[0] || '';
        const giftTextW = ctx.measureText(giftLabel).width;
        const badgeW = Math.min(textMaxW, giftTextW + (gImg ? 40 : 24));

        drawRoundedRect(ctx, textX, badgeY, badgeW, 28, 8);
        ctx.fillStyle = 'rgba(255, 184, 0, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (gImg) {
          ctx.drawImage(gImg, textX + 6, badgeY + 4, 20, 20);
        }
        ctx.fillStyle = '#FFD700';
        ctx.fillText(giftLabel, badgeTextX, badgeY + 19);
      });

      // 5. Footer
      const footerY = totalHeight - footerH;
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, footerY + 14);
      ctx.lineTo(width - padX, footerY + 14);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 16px Montserrat, Arial, sans-serif';
      ctx.fillText('Congratulations to all our lucky winners!', width / 2, footerY + 46);

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 13px Montserrat, Arial, sans-serif';
      ctx.fillText('Wishing you a Merry Christmas & Happy New Year  •  Continental Insurance', width / 2, footerY + 70);

      // Export to PNG
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `continental_winners_${dateFilter || 'all'}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, 'image/png');
    } catch (err) {
      console.error('Poster generation failed:', err);
      alert('Failed to generate poster image.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(2, 6, 23, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '960px',
          maxHeight: '90vh',
          background: '#081530',
          border: '2px solid #FFB800',
          borderRadius: '18px',
          boxShadow: '0 25px 70px rgba(0, 0, 0, 0.75)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        {/* Top Modal Header */}
        <div style={{
          padding: '16px 22px',
          borderBottom: '1px solid rgba(255, 184, 0, 0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          background: 'rgba(0, 23, 61, 0.9)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Trophy size={24} color="#FFB800" />
            <div>
              <h2 style={{ margin: 0, color: '#FFB800', fontSize: '1.15rem', fontFamily: 'var(--font-heading)' }}>
                Prizes Awarded &amp; Email Winner Poster
              </h2>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#94A3B8' }}>
                Filter by date and download a ready-to-share PNG image for email
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '8px',
              color: '#FFFFFF',
              padding: '6px',
              cursor: 'pointer',
              display: 'flex'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Filter & Download Toolbar */}
        <div style={{
          padding: '14px 22px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          background: 'rgba(0, 15, 42, 0.7)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#CBD5E1', fontSize: '0.85rem' }}>
              <Calendar size={16} color="#FFB800" /> Filter Date:
            </span>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="admin-input"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '0.85rem' }}
            />
            <button
              type="button"
              onClick={() => setDateFilter(getTodayStr())}
              className="admin-btn"
              style={{
                padding: '6px 12px',
                fontSize: '0.8rem',
                background: dateFilter === getTodayStr() ? '#00509E' : 'rgba(255,255,255,0.08)',
                border: '1px solid #00509E',
                color: '#FFFFFF'
              }}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="admin-btn"
              style={{
                padding: '6px 12px',
                fontSize: '0.8rem',
                background: dateFilter === '' ? '#00509E' : 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: '#FFFFFF'
              }}
            >
              All Dates
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPoster}
            disabled={downloading || loading || winners.length === 0}
            className="admin-btn admin-btn-gold"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: '800',
              padding: '9px 18px',
              opacity: (downloading || loading || winners.length === 0) ? 0.55 : 1
            }}
          >
            {downloading ? <Loader2 size={16} /> : <Download size={16} />}
            {downloading ? 'Generating PNG...' : `Download Winner Image (${winners.length})`}
          </button>
        </div>

        {/* Live Poster Preview Area */}
        <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '48px', color: '#FFB800', fontSize: '1rem' }}>
              Loading winners &amp; employee photos...
            </div>
          ) : winners.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px', color: '#94A3B8' }}>
              No winners found for {dateFilter || 'this campaign'}.
            </div>
          ) : (
            <div style={{
              borderRadius: '16px',
              overflow: 'hidden',
              border: '2px solid rgba(255, 215, 0, 0.5)',
              background: 'linear-gradient(180deg, #5C0606 0%, #3B0303 55%, #1A0202 100%)',
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5)'
            }}>
              {/* White Continental Header */}
              <div style={{
                background: '#FFFFFF',
                padding: '14px 20px',
                borderBottom: '4px solid #FFB800',
                display: 'flex',
                justifyContent: 'center'
              }}>
                <img
                  src={campaign?.theme?.logoUrl || '/assets/ContinentalLogo.png'}
                  alt="Continental Insurance"
                  style={{ height: '54px', objectFit: 'contain' }}
                />
              </div>

              {/* Hero Title */}
              <div style={{ textAlign: 'center', padding: '22px 20px 16px', borderBottom: '1px solid rgba(255, 215, 0, 0.25)' }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(255, 184, 0, 0.16)',
                  border: '1px solid #FFD700',
                  color: '#FFD700',
                  padding: '4px 14px',
                  borderRadius: '999px',
                  fontSize: '0.72rem',
                  fontWeight: '800',
                  letterSpacing: '1.2px',
                  marginBottom: '10px'
                }}>
                  <Sparkles size={13} /> SEASON&apos;S GREETINGS &bull; OFFICIAL WINNERS <Sparkles size={13} />
                </div>
                <h3 style={{
                  margin: '0 0 6px 0',
                  color: '#FFFFFF',
                  fontSize: '1.55rem',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: '900',
                  letterSpacing: '1px'
                }}>
                  {(campaign?.name || 'CONTINENTAL X-MAS CELEBRATION').toUpperCase()}
                </h3>
                <div style={{ color: '#FDE68A', fontSize: '0.92rem', fontWeight: '600' }}>
                  {formattedDateLabel} &bull; {winners.length} Winner{winners.length === 1 ? '' : 's'}
                </div>
              </div>

              {/* Winners Grid */}
              <div style={{
                padding: '20px',
                display: 'grid',
                gridTemplateColumns: winners.length === 1
                  ? 'minmax(0, 520px)'
                  : 'repeat(auto-fit, minmax(310px, 1fr))',
                justifyContent: 'center',
                gap: '14px'
              }}>
                {winners.map((w, idx) => (
                  <div
                    key={w.id || idx}
                    style={{
                      background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.9) 0%, rgba(10, 15, 30, 0.96) 100%)',
                      border: '1.5px solid rgba(255, 184, 0, 0.55)',
                      borderRadius: '14px',
                      padding: '14px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px'
                    }}
                  >
                    {w.employeePhoto ? (
                      <img
                        src={w.employeePhoto}
                        alt={w.employeeName || w.epf}
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        style={{
                          width: '64px',
                          height: '64px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '2.5px solid #FFD700',
                          flexShrink: 0,
                          background: '#1E293B'
                        }}
                      />
                    ) : (
                      <div style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        background: '#1E293B',
                        border: '2.5px solid #FFD700',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#FFD700',
                        fontWeight: '800',
                        fontSize: '1.1rem',
                        flexShrink: 0
                      }}>
                        {(w.employeeName || w.epf || 'W').split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase()}
                      </div>
                    )}

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ color: '#FFFFFF', fontWeight: '700', fontSize: '0.98rem', lineHeight: 1.25 }}>
                        {w.employeeName || (w.epf ? `Staff EPF: ${w.epf}` : 'Staff Winner')}
                      </div>
                      <div style={{ color: '#38BDF8', fontSize: '0.78rem', fontWeight: '600', marginTop: '3px' }}>
                        {w.epf ? `EPF: ${w.epf}` : ''}
                        {(w.department || w.branch) ? ` • ${[w.department, w.branch].filter(Boolean).join(' / ')}` : ''}
                      </div>
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginTop: '7px',
                        background: 'rgba(255, 184, 0, 0.16)',
                        border: '1px solid rgba(255, 215, 0, 0.55)',
                        borderRadius: '8px',
                        padding: '4px 10px'
                      }}>
                        {w.giftImage ? (
                          <img src={w.giftImage} alt="" style={{ width: '16px', height: '16px', objectFit: 'contain' }} />
                        ) : (
                          <Gift size={13} color="#FFD700" />
                        )}
                        <span style={{ color: '#FFD700', fontWeight: '700', fontSize: '0.8rem' }}>
                          {w.giftName}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer */}
              <div style={{
                padding: '14px 20px 18px',
                borderTop: '1px solid rgba(255, 215, 0, 0.25)',
                textAlign: 'center'
              }}>
                <div style={{ color: '#FDE68A', fontWeight: '700', fontSize: '0.9rem' }}>
                  Congratulations to all our lucky winners!
                </div>
                <div style={{ color: '#CBD5E1', fontSize: '0.75rem', marginTop: '3px' }}>
                  Wishing you a Merry Christmas &amp; Happy New Year &bull; Continental Insurance
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
