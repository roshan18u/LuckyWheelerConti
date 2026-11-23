import React from 'react';
import { RotateCw, Frown } from 'lucide-react';

export default function TryAgainModal({
  isOpen,
  onClose,
  title = "SO CLOSE!",
  message = "Better luck next time!"
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div className="tryagain-modal-card animate-scale-up">
        <div className="tryagain-content-inner">
          <div className="tryagain-icon-wrap">
            <Frown size={56} className="frown-icon" />
          </div>

          <h2 className="tryagain-headline">{title}</h2>
          <p className="tryagain-subhead">{message}</p>
          <p className="tryagain-encourage">Don't worry! Try your luck again in the next turn!</p>

          <button onClick={onClose} className="spin-again-btn">
            <RotateCw size={18} style={{ marginRight: '8px' }} />
            SPIN AGAIN
          </button>
        </div>
      </div>
    </div>
  );
}
