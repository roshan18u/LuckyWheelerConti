import React, { useState, useEffect, useRef } from 'react';

// Contrast helper: returns white or dark text based on background luminance
function getContrastColor(hexColor) {
  if (!hexColor || !hexColor.startsWith('#')) return '#FFFFFF';
  const c = hexColor.substring(1);
  const rgb = parseInt(c.length === 3 ? c.split('').map(x => x + x).join('') : c, 16);
  const r = (rgb >> 16) & 0xff;
  const g = (rgb >> 8) & 0xff;
  const b = (rgb >> 0) & 0xff;
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma > 175 ? '#00173D' : '#FFFFFF';
}

// Split multi-word label into balanced, attractive lines
function formatLabelLines(text) {
  if (!text) return [''];
  const words = text.trim().split(/\s+/);
  if (words.length <= 1) return [text];
  if (words.length === 2) return [words[0], words[1]];
  
  let best = [text];
  let minDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const line1 = words.slice(0, i).join(' ');
    const line2 = words.slice(i).join(' ');
    const diff = Math.abs(line1.length - line2.length);
    if (diff < minDiff) {
      minDiff = diff;
      best = [line1, line2];
    }
  }
  return best;
}

export default function Wheel({
  prizes = [],
  selectedIndex = 0,
  startSpinning = false,
  onStopSpinning = () => {},
  wheelBorderColor = '#FFB800',
  segmentStrokeColor = '#FFFFFF',
  segmentStrokeWidth = 3,
  enableSeparationLine = true,
  wheelArrowColor = '#E30613',
  wheelArrowGlowColor = '#00E5FF',
  centerLogo = '/assets/ContinentalLogo.png',
  spinDurationSeconds = 5
}) {
  const [rotationDeg, setRotationDeg] = useState(0);
  const [isRotating, setIsRotating] = useState(false);
  const spinTimeoutRef = useRef(null);
  const rotationRef = useRef(0);

  const L = 1000;
  const E = L / 2; // 500
  const w = 488;
  const I = 44;
  const b = w - I + 2; // 446
  const U = 132; // Center hub radius

  // Arc path generator - startAngle = 0 is 12 o'clock (top)
  const createArcPath = (startAngle, endAngle) => {
    const sRad = (startAngle - 90) * (Math.PI / 180);
    const eRad = (endAngle - 90) * (Math.PI / 180);
    const x1 = E + b * Math.cos(sRad);
    const y1 = E + b * Math.sin(sRad);
    const x2 = E + b * Math.cos(eRad);
    const y2 = E + b * Math.sin(eRad);
    const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
    return `M ${E},${E} L ${x1},${y1} A ${b},${b} 0 ${largeArc} 1 ${x2},${y2} Z`;
  };

  useEffect(() => {
    if (startSpinning && !isRotating && prizes.length > 0) {
      triggerSpin();
    }
  }, [startSpinning]);

  const triggerSpin = () => {
    setIsRotating(true);
    const N = Math.max(1, prizes.length);
    const sliceAngle = 360 / N;
    const targetIdx = selectedIndex >= 0 && selectedIndex < N ? selectedIndex : 0;
    
    // Mathematical Alignment:
    // Slice idx center starts at: (idx + 0.5) * sliceAngle degrees clockwise from 12 o'clock.
    // For slice center to land at top indicator needle (0 deg):
    const targetAngle = (360 - (targetIdx + 0.5) * sliceAngle + 360) % 360;
    const currentAngle = rotationRef.current % 360;
    
    // Calculate forward delta to reach targetAngle
    let delta = (targetAngle - currentAngle) % 360;
    if (delta < 0) delta += 360;
    
    const durationSec = Math.max(1, Number(spinDurationSeconds) || 5);
    // Scale revolutions with spin duration so speed feels natural
    const fullSpins = Math.max(3, Math.round(durationSec * 1.6)) * 360;
    const nextRotation = rotationRef.current + fullSpins + delta;
    
    rotationRef.current = nextRotation;
    setRotationDeg(nextRotation);

    if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);

    spinTimeoutRef.current = setTimeout(() => {
      setIsRotating(false);
      onStopSpinning(prizes[targetIdx]);
    }, durationSec * 1000);
  };

  const N = Math.max(1, prizes.length);
  const sliceAngle = 360 / N;
  const imgRadius = b * 0.74; // ~330px from center
  const imgSize = Math.min(94, Math.max(68, (2 * Math.PI * imgRadius) / N * 0.72));

  return (
    <div className="wheel-wrapper">
      {/* Rotating Wheel Layer */}
      <div style={{
        position: 'absolute',
        inset: 0,
        transform: `rotate(${rotationDeg}deg)`,
        transition: isRotating ? `transform ${Math.max(1, Number(spinDurationSeconds) || 5)}s cubic-bezier(0.32, 0, 0.15, 1)` : 'none',
        width: '100%',
        height: '100%'
      }}>
        <svg viewBox={`0 0 ${L} ${L}`} width="100%" height="100%">
          <defs>
            {/* Slice Gloss Highlights */}
            <radialGradient id="sliceRadialGloss" cx="50%" cy="15%" r="85%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.32" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="85%" stopColor="#000000" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.35" />
            </radialGradient>

            {/* Modern Text Drop Shadow */}
            <filter id="modernTextShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#00081C" floodOpacity="0.75" />
            </filter>

            {/* Product Image Drop Shadow */}
            <filter id="productImageShadow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.55" />
            </filter>

            {/* Soft Glow behind product image */}
            <radialGradient id="productImageBackGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
              <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
          </defs>

          {prizes.map((prize, idx) => {
            const startAngle = idx * sliceAngle;
            const endAngle = (idx + 1) * sliceAngle;
            const midAngle = startAngle + sliceAngle / 2;
            const isDarkText = getContrastColor(prize.color) === '#00173D';
            const lines = formatLabelLines((prize.name || '').toUpperCase());
            const hasImage = !!prize.imageUrl;

            // Attractive, modern typography sizing (refined, sleek, smaller)
            const maxLineLength = Math.max(...lines.map(l => l.length));
            let fontSize = 20;
            let textRadius = b * 0.46; // ~205px from center

            if (hasImage) {
              if (maxLineLength > 12) fontSize = 15;
              else if (maxLineLength > 8) fontSize = 17;
              else fontSize = 20;
              textRadius = b * 0.46;
            } else {
              // Non-prize / text only
              if (maxLineLength > 13) fontSize = 18;
              else if (maxLineLength > 9) fontSize = 21;
              else fontSize = 24;
              textRadius = b * 0.58;
            }

            const textFill = isDarkText ? '#00173D' : (prize.isPrize ? '#FFFBEB' : '#FFFFFF');
            const strokeColor = isDarkText ? '#FFFFFF' : '#000D24';
            const strokeWidth = isDarkText ? 2.5 : 3.2;

            return (
              <g key={prize.id || idx}>
                {/* 1. Base Slice Color */}
                <path
                  d={createArcPath(startAngle, endAngle)}
                  fill={prize.color || '#003882'}
                />

                {/* 2. 3D Convex Gloss Sheen */}
                <path
                  d={createArcPath(startAngle, endAngle)}
                  fill="url(#sliceRadialGloss)"
                  pointerEvents="none"
                />

                {/* 3. Slice Separation Spoke Dividers */}
                {enableSeparationLine && (
                  <path
                    d={createArcPath(startAngle, endAngle)}
                    fill="none"
                    stroke={segmentStrokeColor || '#FFFFFF'}
                    strokeWidth={segmentStrokeWidth || 3}
                    strokeLinejoin="round"
                  />
                )}

                {/* 4. Segment Contents Rotated to midAngle */}
                <g transform={`rotate(${midAngle} ${E} ${E})`}>
                  {/* Prize Product Image */}
                  {hasImage && (
                    <g>
                      {/* Subtle Ambient Backing Disc */}
                      <circle
                        cx={E}
                        cy={E - imgRadius}
                        r={imgSize * 0.54}
                        fill="url(#productImageBackGlow)"
                      />
                      <image
                        href={prize.imageUrl}
                        x={E - imgSize / 2}
                        y={E - imgRadius - imgSize / 2}
                        width={imgSize}
                        height={imgSize}
                        preserveAspectRatio="xMidYMid meet"
                        filter="url(#productImageShadow)"
                      />
                    </g>
                  )}

                  {/* Attractive Modern Typography */}
                  <text
                    filter="url(#modernTextShadow)"
                    fontSize={fontSize}
                    fontFamily="'Outfit', 'Poppins', 'Montserrat', sans-serif"
                    fontWeight="700"
                    letterSpacing="0.6px"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    {lines.map((line, lineIdx) => {
                      const lineCount = lines.length;
                      const yOffset = (lineIdx - (lineCount - 1) / 2) * (fontSize * 1.18);
                      return (
                        <tspan
                          key={lineIdx}
                          x={E}
                          y={E - textRadius + yOffset}
                          fill={textFill}
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          strokeLinejoin="round"
                          paintOrder="stroke fill"
                        >
                          {line}
                        </tspan>
                      );
                    })}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Static Overlays: Luxury Outer Rim, Casino LED Bulbs, 3D Center Hub & Needle */}
      <svg
        viewBox={`0 0 ${L} ${L}`}
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'visible'
        }}
      >
        <defs>
          {/* Metallic Gold Gradient for Outer Bezel */}
          <linearGradient id="metallicGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF4B8" />
            <stop offset="20%" stopColor="#FFB800" />
            <stop offset="45%" stopColor="#D48A00" />
            <stop offset="70%" stopColor="#FFE066" />
            <stop offset="90%" stopColor="#FFB800" />
            <stop offset="100%" stopColor="#8C5800" />
          </linearGradient>

          {/* Golden Ambient Glow for Bulbs */}
          <radialGradient id="bulbGold" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="40%" stopColor="#FFF3B0" />
            <stop offset="80%" stopColor="#FFB800" />
            <stop offset="100%" stopColor="#CC8800" />
          </radialGradient>

          {/* Warm Incandescent Carnival Bulb */}
          <radialGradient id="bulbWarmWhite" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#FFF9E6" />
            <stop offset="85%" stopColor="#FFE082" />
            <stop offset="100%" stopColor="#E6A800" />
          </radialGradient>

          {/* LED Glow filter */}
          <filter id="bulbGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="glow" />
            <feMerge>
              <feMergeNode in="glow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Center Hub 3D Sapphire Dome Gradient */}
          <radialGradient id="hubRadial3D" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#0066CC" />
            <stop offset="45%" stopColor="#003882" />
            <stop offset="85%" stopColor="#001F52" />
            <stop offset="100%" stopColor="#00102E" />
          </radialGradient>

          {/* Modern Pointer Red Gradient */}
          <linearGradient id="pointerRedGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF4A55" />
            <stop offset="40%" stopColor="#E30613" />
            <stop offset="85%" stopColor="#A8000B" />
            <stop offset="100%" stopColor="#5E0005" />
          </linearGradient>

          {/* Pointer Metallic Bezel Gradient */}
          <linearGradient id="pointerChromeGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>

          {/* Pointer Realistic Downward Drop Shadow */}
          <filter id="pointerModernShadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#000000" floodOpacity="0.7" />
          </filter>
        </defs>

        {/* 1. Outer Deep Shadow Inset Ring */}
        <circle cx={E} cy={E} r={w + 2} fill="none" stroke="#000817" strokeWidth={6} strokeOpacity={0.6} />

        {/* 2. Outer Luxury Metallic Bezel */}
        <circle
          cx={E}
          cy={E}
          r={w - I / 2}
          fill="none"
          stroke="url(#metallicGoldRim)"
          strokeWidth={I}
          style={{ filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.45))' }}
        />

        {/* 3. Outer Edge Fine Golden Trim */}
        <circle cx={E} cy={E} r={w} fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeOpacity={0.7} />
        {/* 4. Inner Edge Fine Trim */}
        <circle cx={E} cy={E} r={w - I + 2} fill="none" stroke="#FFFFFF" strokeWidth={3} strokeOpacity={0.8} />

        {/* 5. 24 Casino-Grade LED Lights Around the Perimeter */}
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 360) / 24 * (Math.PI / 180);
          const studR = w - I / 2;
          const sx = E + studR * Math.cos(angle);
          const sy = E + studR * Math.sin(angle);
          const isGoldBulb = i % 2 === 0;

          return (
            <g key={i}>
              {/* Chrome Socket Ring */}
              <circle
                cx={sx}
                cy={sy}
                r={8.5}
                fill="#00173D"
                stroke="#64748B"
                strokeWidth={1.8}
              />
              {/* Glowing Glass Bulb */}
              <circle
                cx={sx}
                cy={sy}
                r={6.5}
                fill={isGoldBulb ? "url(#bulbGold)" : "url(#bulbWarmWhite)"}
                filter="url(#bulbGlow)"
              />
              {/* Specular Highlight Dot */}
              <circle
                cx={sx - 1.8}
                cy={sy - 1.8}
                r={1.8}
                fill="#FFFFFF"
                opacity={0.85}
              />
            </g>
          );
        })}

        {/* 6. Multi-Tiered Center 3D Hub */}
        {/* Outer Gold Bezel */}
        <circle cx={E} cy={E} r={U + 14} fill="none" stroke="url(#metallicGoldRim)" strokeWidth={10} style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.5))' }} />
        {/* Inner Chrome Trim */}
        <circle cx={E} cy={E} r={U + 5} fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeOpacity={0.8} />
        {/* Sapphire 3D Dome */}
        <circle cx={E} cy={E} r={U} fill="url(#hubRadial3D)" />
        {/* Fine Inner Groove */}
        <circle cx={E} cy={E} r={U - 10} fill="none" stroke="#FFB800" strokeWidth={2} strokeOpacity={0.7} />
        {/* Dark Midnight Blue Core Plate */}
        <circle cx={E} cy={E} r={U - 16} fill="#001438" />

        {/* Center Continental Brand Logo */}
        {centerLogo && (
          <image
            href={centerLogo}
            x={E - U * 0.76}
            y={E - U * 0.76}
            width={U * 1.52}
            height={U * 1.52}
            preserveAspectRatio="xMidYMid meet"
            style={{ filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.6))' }}
          />
        )}

        {/* 7. Modern Aerodynamic Pointer Needle (Top 12 o'clock) */}
        <g filter="url(#pointerModernShadow)">
          {/* Chrome Outer Housing */}
          <path
            d={`M ${E - 44},${E - w - 8} 
               L ${E + 44},${E - w - 8} 
               Q ${E + 34},${E - w + 35} ${E},${E - w + 86} 
               Q ${E - 34},${E - w + 35} ${E - 44},${E - w - 8} Z`}
            fill="url(#pointerChromeGradient)"
            stroke="#FFFFFF"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          {/* Vibrant Red Body Core */}
          <path
            d={`M ${E - 34},${E - w - 2} 
               L ${E + 34},${E - w - 2} 
               Q ${E + 24},${E - w + 32} ${E},${E - w + 74} 
               Q ${E - 24},${E - w + 32} ${E - 34},${E - w - 2} Z`}
            fill="url(#pointerRedGradient)"
          />
          {/* Sleek Specular Needle Ridge */}
          <path
            d={`M ${E},${E - w} L ${E},${E - w + 70}`}
            stroke="#FFA8AE"
            strokeWidth={2.5}
            strokeLinecap="round"
            opacity={0.8}
          />
          {/* Top Pivot Stud / Jewel */}
          <circle cx={E} cy={E - w + 14} r={14} fill="#00173D" stroke="#FFFFFF" strokeWidth={3} />
          <circle cx={E} cy={E - w + 14} r={8} fill="url(#pointerRedGradient)" />
          <circle cx={E - 2} cy={E - w + 12} r={2.5} fill="#FFFFFF" opacity={0.9} />
        </g>
      </svg>
    </div>
  );
}
