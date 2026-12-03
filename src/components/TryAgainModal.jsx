import React, { useState, useEffect } from 'react';
import { Snowflake, Sparkles } from 'lucide-react';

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
      <div className="tryagain-modal-card xmas-tryagain-card animate-scale-up" onClick={(e) => e.stopPropagation()}>
        <div className="xmas-snow-layer" aria-hidden="true">
          <span>❄️</span><span>🎄</span><span>✨</span><span>❄️</span><span>⭐</span>
        </div>

        <div className="tryagain-content-inner" style={{ position: 'relative', zIndex: 2 }}>
          <div className="tryagain-medallion xmas-tryagain-medallion">
            <Snowflake size={38} color="#FFD700" />
          </div>

          <div className="xmas-season-pill">
            <Sparkles size={14} /> SEASON&apos;S GREETINGS <Sparkles size={14} />
          </div>

          <h2 className="tryagain-headline">{title}</h2>
          <p className="tryagain-subhead">{message}</p>
          <p className="tryagain-encourage">
            Wishing you a Merry Christmas from Continental Insurance!
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', width: '100%', marginTop: '8px' }}>
            <button onClick={onClose} className="spin-again-btn xmas-spin-again-btn">
              CONTINUE ({countdown}s)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
