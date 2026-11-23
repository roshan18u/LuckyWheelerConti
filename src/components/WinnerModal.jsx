import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, Sparkles, X } from 'lucide-react';

export default function WinnerModal({
  isOpen,
  onClose,
  prizeName,
  prizeImage,
  slotNumber
}) {
  useEffect(() => {
    if (isOpen) {
      // Fire multi-stage celebratory confetti
      const end = Date.now() + 3.5 * 1000;
      const colors = ['#1D48B5', '#FFB800', '#E61C24', '#FFFFFF', '#00D2FF'];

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
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div className="winner-modal-card animate-scale-up">
        {/* Glow behind card */}
        <div className="card-glow-aura" />

        <button onClick={onClose} className="modal-close-btn" title="Close">
          <X size={20} />
        </button>

        <div className="modal-content-inner">
          <div className="celebration-badge">
            <Sparkles size={20} className="sparkle-icon" />
            <span>WINNER!</span>
            <Sparkles size={20} className="sparkle-icon" />
          </div>

          <h1 className="winner-headline">CONGRATULATIONS!</h1>
          <p className="winner-subhead">You've hit the lucky slice!</p>

          <div className="gift-display-container">
            {prizeImage ? (
              <img
                src={prizeImage}
                alt={prizeName}
                className="gift-won-image"
              />
            ) : (
              <div className="gift-icon-placeholder">
                <Award size={72} color="#FFB800" />
              </div>
            )}
            <div className="gift-title-badge">
              <span className="gift-won-name">{prizeName}</span>
              {slotNumber && <span className="gift-slot-tag">Slot #{slotNumber}</span>}
            </div>
          </div>

          <button onClick={onClose} className="claim-btn">
            CLAIM PRIZE & NEXT SPIN
          </button>
        </div>
      </div>
    </div>
  );
}
