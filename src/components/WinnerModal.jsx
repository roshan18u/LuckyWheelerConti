import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { X, Gift, Sparkles } from 'lucide-react';

export default function WinnerModal({
  isOpen,
  onClose,
  prizeName,
  prizeImage,
  slotNumber
}) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (!isOpen) {
      setCountdown(5);
      return;
    }

    setCountdown(5);

    // Auto-close after 5 seconds
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Celebratory Christmas confetti (Red, Pine Green, Gold, Snow White)
    const end = Date.now() + 3 * 1000;
    const colors = ['#E30613', '#10B981', '#FFD700', '#FFFFFF'];

    (function frame() {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 65,
        origin: { x: 0, y: 0.7 },
        colors
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 65,
        origin: { x: 1, y: 0.7 },
        colors
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    })();

    return () => clearInterval(timer);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="winner-modal-card xmas-winner-card animate-scale-up" onClick={(e) => e.stopPropagation()}>
        <div className="xmas-snow-layer" aria-hidden="true">
          <span>❄️</span><span>✨</span><span>🎄</span><span>❄️</span><span>⭐</span><span>✨</span>
        </div>

        <button onClick={onClose} className="modal-close-btn" title="Close">
          <X size={20} />
        </button>

        <div className="modal-content-inner" style={{ position: 'relative', zIndex: 2 }}>
          <div className="celebration-badge xmas-badge">
            <Sparkles size={16} />
            <span>MERRY X-MAS WINNER</span>
            <Sparkles size={16} />
          </div>

          <h1 className="winner-headline">CONGRATULATIONS!</h1>
          <p className="winner-subhead">You&apos;ve won a Continental Insurance Christmas Gift</p>

          <div className="gift-display-container xmas-gift-box">
            {prizeImage ? (
              <img
                src={prizeImage}
                alt={prizeName}
                className="gift-won-image"
              />
            ) : (
              <div className="gift-icon-placeholder">
                <Gift size={64} color="#FFD700" />
              </div>
            )}
            <div className="gift-title-badge">
              <span className="gift-won-name">{prizeName}</span>
              {slotNumber && <span className="gift-slot-tag">Slot #{slotNumber}</span>}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '4px' }}>
            <button onClick={onClose} className="claim-btn xmas-claim-btn">
              COLLECT X-MAS GIFT ({countdown}s)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
