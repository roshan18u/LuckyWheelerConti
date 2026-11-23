import React, { useState, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';

export default function TryAgainModal({
  isOpen,
  onClose,
  title = "Try Again",
  message = "Better luck on your next spin!"
}) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (!isOpen) {
      setCountdown(5);
      return;
    }

    setCountdown(5);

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

    return () => clearInterval(timer);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="tryagain-modal-card animate-scale-up" onClick={(e) => e.stopPropagation()}>
        <div className="tryagain-content-inner">
          <div className="tryagain-medallion">
            <RotateCcw size={38} color="#FFB800" />
          </div>

          <h2 className="tryagain-headline">{title}</h2>
          <p className="tryagain-subhead">{message}</p>
          <p className="tryagain-encourage">Thank you for participating in the Anchor promotion.</p>

          <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '8px' }}>
            <button onClick={onClose} className="spin-again-btn">
              CONTINUE ({countdown}s)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
