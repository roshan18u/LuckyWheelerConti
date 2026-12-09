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
    : 'All Celebration Dates';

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

      // 1. Bright, warm pearl-ivory & soft festive blush background so winners pop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, totalHeight);
      bgGrad.addColorStop(0, '#FFFDF9');
      bgGrad.addColorStop(0.55, '#FFF5E8');
      bgGrad.addColorStop(1, '#FCE8E8');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, totalHeight);

      // Subtle festive gold & crimson bokeh circles on light background
      const bokehColors = ['rgba(245, 158, 11, 0.09)', 'rgba(200, 16, 46, 0.06)', 'rgba(255, 255, 255, 0.55)'];
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        const bx = ((i * 193) % (width - 80)) + 40;
        const by = topWhiteBarH + heroH + 30 + ((i * 257) % Math.max(200, totalHeight - topWhiteBarH - heroH - 60));
        const br = 26 + (i % 4) * 18;
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = bokehColors[i % bokehColors.length];
        ctx.fill();
      }

      // 2. Crisp Pearl-White Top Header Band for Continental Logo
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, topWhiteBarH);

      // Gold trim line under white header
      const trimGrad = ctx.createLinearGradient(0, 0, width, 0);
      trimGrad.addColorStop(0, '#D97706');
      trimGrad.addColorStop(0.5, '#FBBF24');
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

      // 3. Vibrant Continental Crimson Hero Banner
      const heroY = topWhiteBarH;
      const heroGrad = ctx.createLinearGradient(0, heroY, width, heroY + heroH);
      heroGrad.addColorStop(0, '#B91C1C');
      heroGrad.addColorStop(0.5, '#DC2626');
      heroGrad.addColorStop(1, '#991B1B');
      ctx.fillStyle = heroGrad;
      ctx.fillRect(0, heroY, width, heroH - 8);

      // Gold bottom border of hero banner
      ctx.fillStyle = trimGrad;
      ctx.fillRect(0, heroY + heroH - 8, width, 5);

      ctx.textAlign = 'center';

      // Season's Greetings pill
      const pillW = 390;
      const pillH = 30;
      drawRoundedRect(ctx, (width - pillW) / 2, heroY + 20, pillW, pillH, 15);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FEF3C7';
      ctx.font = 'bold 13px Montserrat, Arial, sans-serif';
      ctx.fillText("SEASON'S GREETINGS  •  OFFICIAL WINNERS", width / 2, heroY + 40);

      // Main Title
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 38px Outfit, Montserrat, Arial, sans-serif';
      const titleText = (campaign?.name || 'CONTINENTAL X-MAS CELEBRATION').toUpperCase();
      ctx.fillText(titleText, width / 2, heroY + 94);

      // Date & Winner Count Subheading
      ctx.fillStyle = '#FEF3C7';
      ctx.font = '600 18px Montserrat, Arial, sans-serif';
      ctx.fillText(
        `${formattedDateLabel}   •   ${winners.length} Winner${winners.length === 1 ? '' : 's'}`,
        width / 2,
        heroY + 130
      );

      // 4. Crisp White Winner Cards Grid
      const cardW = cols === 1
        ? 640
        : (width - padX * 2 - gapX * (cols - 1)) / cols;

      winners.forEach((w, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const startX = cols === 1 ? (width - cardW) / 2 : padX + col * (cardW + gapX);
        const startY = gridTop + row * (cardH + gapY);

        // Soft drop shadow
        ctx.save();
        ctx.shadowColor = 'rgba(153, 27, 27, 0.12)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        drawRoundedRect(ctx, startX, startY, cardW, cardH, 16);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.restore();

        // Card border
        drawRoundedRect(ctx, startX, startY, cardW, cardH, 16);
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
        ctx.lineWidth = 1.75;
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
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(avatarCx - avatarR, avatarCy - avatarR, avatarR * 2, avatarR * 2);
          ctx.fillStyle = '#B91C1C';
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
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Text block to the right of avatar
        const textX = avatarCx + avatarR + 18;
        const textMaxW = cardW - (textX - startX) - 18;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        const displayName = w.employeeName || (w.epf ? `Staff EPF: ${w.epf}` : 'Staff Winner');
        ctx.fillStyle = '#0F172A';
        ctx.font = `800 ${cols === 3 ? 16 : 19}px Outfit, Montserrat, Arial, sans-serif`;
        const nameLines = wrapText(ctx, displayName, textMaxW, 2);
        nameLines.forEach((line, li) => {
          ctx.fillText(line, textX, startY + 38 + li * 22);
        });

        const metaOffsetY = startY + 38 + (nameLines.length - 1) * 22 + 22;
        const metaParts = [
          w.epf ? `EPF: ${w.epf}` : '',
          [w.department, w.branch].filter(Boolean).join(' / ')
        ].filter(Boolean);
        ctx.fillStyle = '#0369A1';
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
        ctx.fillStyle = '#FEF3C7';
        ctx.fill();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (gImg) {
          ctx.drawImage(gImg, textX + 6, badgeY + 4, 20, 20);
        }
        ctx.fillStyle = '#92400E';
        ctx.fillText(giftLabel, badgeTextX, badgeY + 19);
      });

      // 5. Footer
      const footerY = totalHeight - footerH;
      ctx.strokeStyle = 'rgba(185, 28, 28, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, footerY + 14);
      ctx.lineTo(width - padX, footerY + 14);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#991B1B';
      ctx.font = '800 16px Montserrat, Arial, sans-serif';
      ctx.fillText('Congratulations to all our lucky winners!', width / 2, footerY + 46);

      ctx.fillStyle = '#475569';
      ctx.font = '600 13px Montserrat, Arial, sans-serif';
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
              border: '2px solid rgba(245, 158, 11, 0.6)',
              background: 'linear-gradient(180deg, #FFFDF9 0%, #FFF5E8 55%, #FCE8E8 100%)',
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)'
            }}>
              {/* White Continental Header */}
              <div style={{
                background: '#FFFFFF',
                padding: '14px 20px',
                borderBottom: '4px solid #F59E0B',
                display: 'flex',
                justifyContent: 'center'
              }}>
                <img
                  src={campaign?.theme?.logoUrl || '/assets/ContinentalLogo.png'}
                  alt="Continental Insurance"
                  style={{ height: '54px', objectFit: 'contain' }}
                />
              </div>

              {/* Vibrant Crimson Hero Title */}
              <div style={{
                textAlign: 'center',
                padding: '20px 20px 18px',
                background: 'linear-gradient(135deg, #B91C1C 0%, #DC2626 50%, #991B1B 100%)',
                borderBottom: '4px solid #F59E0B'
              }}>
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(255, 255, 255, 0.16)',
                  border: '1px solid #FDE68A',
                  color: '#FEF3C7',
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
                <div style={{ color: '#FEF3C7', fontSize: '0.92rem', fontWeight: '600' }}>
                  {formattedDateLabel} &bull; {winners.length} Winner{winners.length === 1 ? '' : 's'}
                </div>
              </div>

              {/* Crisp White Winners Grid */}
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
                      background: '#FFFFFF',
                      border: '1.5px solid rgba(217, 119, 6, 0.45)',
                      boxShadow: '0 6px 18px rgba(153, 27, 27, 0.1)',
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
                          border: '3px solid #F59E0B',
                          flexShrink: 0,
                          background: '#FEF3C7'
                        }}
                      />
                    ) : (
                      <div style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        background: '#FEF3C7',
                        border: '3px solid #F59E0B',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#B91C1C',
                        fontWeight: '800',
                        fontSize: '1.1rem',
                        flexShrink: 0
                      }}>
                        {(w.employeeName || w.epf || 'W').split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase()}
                      </div>
                    )}

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ color: '#0F172A', fontWeight: '800', fontSize: '0.98rem', lineHeight: 1.25 }}>
                        {w.employeeName || (w.epf ? `Staff EPF: ${w.epf}` : 'Staff Winner')}
                      </div>
                      <div style={{ color: '#0369A1', fontSize: '0.78rem', fontWeight: '600', marginTop: '3px' }}>
                        {w.epf ? `EPF: ${w.epf}` : ''}
                        {(w.department || w.branch) ? ` • ${[w.department, w.branch].filter(Boolean).join(' / ')}` : ''}
                      </div>
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginTop: '7px',
                        background: '#FEF3C7',
                        border: '1px solid #F59E0B',
                        borderRadius: '8px',
                        padding: '4px 10px'
                      }}>
                        {w.giftImage ? (
                          <img src={w.giftImage} alt="" style={{ width: '16px', height: '16px', objectFit: 'contain' }} />
                        ) : (
                          <Gift size={13} color="#92400E" />
                        )}
                        <span style={{ color: '#92400E', fontWeight: '700', fontSize: '0.8rem' }}>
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
                borderTop: '1px solid rgba(185, 28, 28, 0.2)',
                textAlign: 'center'
              }}>
                <div style={{ color: '#991B1B', fontWeight: '800', fontSize: '0.9rem' }}>
                  Congratulations to all our lucky winners!
                </div>
                <div style={{ color: '#475569', fontSize: '0.75rem', fontWeight: '600', marginTop: '3px' }}>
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
