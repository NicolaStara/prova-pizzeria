"use client";

import { useState, useEffect } from "react";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("cookie-consent");
    if (!consent) {
      setVisible(true);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("cookie-consent", "all");
    setVisible(false);
  };

  const handleNecessary = () => {
    localStorage.setItem("cookie-consent", "necessary");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="cookie-banner">
      <div className="cookie-banner-content">
        <div className="cookie-banner-text">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--red)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0, marginTop: 2 }}
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 8v4M12 16h.01" />
          </svg>
          <p>
            Questo sito usa cookie tecnici e, se accetti, cookie analitici
            (Hotjar) per migliorare la tua esperienza.
          </p>
        </div>
        <div className="cookie-banner-actions">
          <button
            className="cookie-btn-necessary"
            onClick={handleNecessary}
          >
            Solo necessari
          </button>
          <button
            className="cookie-btn-accept"
            onClick={handleAccept}
          >
            Accetta tutto
          </button>
        </div>
      </div>
    </div>
  );
}
