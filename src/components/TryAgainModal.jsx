import React from 'react';
import { RotateCcw } from 'lucide-react';

export default function TryAgainModal({
  isOpen,
  onClose,
  title = "THANK YOU FOR PLAYING",
  message = "Better luck on your next spin!"
}) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop">
      <div className="tryagain-modal-card animate-scale-up">
        <div className="tryagain-content-inner">
          <div className="tryagain-medallion">
            <RotateCcw size={38} color="#FFB800" />
          </div>

          <h2 className="tryagain-headline">{title}</h2>
          <p className="tryagain-subhead">{message}</p>
          <p className="tryagain-encourage">Thank you for participating in the Anchor promotion.</p>

          <button onClick={onClose} className="spin-again-btn">
            CONTINUE
          </button>
        </div>
      </div>
    </div>
  );
}
