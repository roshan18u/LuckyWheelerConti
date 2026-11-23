import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { X, Gift } from 'lucide-react';

export default function WinnerModal({
  isOpen,
  onClose,
  prizeName,
  prizeImage,
  slotNumber
}) {
  useEffect(() => {
    if (isOpen) {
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
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div className="winner-modal-card animate-scale-up">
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

          <button onClick={onClose} className="claim-btn">
            COLLECT PRIZE
          </button>
        </div>
      </div>
    </div>
  );
}
