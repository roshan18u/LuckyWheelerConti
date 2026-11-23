import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { X, Gift } from 'lucide-react';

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

    // Celebratory brand confetti
    const end = Date.now() + 3 * 1000;
    const colors = ['#003882', '#FFB800', '#E30613', '#FFFFFF'];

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
      <div className="winner-modal-card animate-scale-up" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="modal-close-btn" title="Close">
          <X size={20} />
        </button>

        <div className="modal-content-inner">
          <div className="celebration-badge">
            <span>PRIZE WINNER</span>
          </div>

          <h1 className="winner-headline">CONGRATULATIONS!</h1>
          <p className="winner-subhead">You've won an official Anchor promotional gift</p>

          <div className="gift-display-container">
            {prizeImage ? (
              <img
                src={prizeImage}
                alt={prizeName}
                className="gift-won-image"
              />
            ) : (
              <div className="gift-icon-placeholder">
                <Gift size={64} color="#FFB800" />
              </div>
            )}
            <div className="gift-title-badge">
              <span className="gift-won-name">{prizeName}</span>
              {slotNumber && <span className="gift-slot-tag">Slot #{slotNumber}</span>}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '4px' }}>
            <button onClick={onClose} className="claim-btn">
              COLLECT PRIZE ({countdown}s)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
