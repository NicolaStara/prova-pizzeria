"use client";

import { useEffect, useState } from "react";

export default function LoadingScreen() {
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("loaded")) return;

    setVisible(true);
    document.body.style.overflow = "hidden";

    const start = performance.now();
    const duration = 2000;

    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 2);
      setProgress(Math.round(eased * 100));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    const fadeTimer = setTimeout(() => {
      setFading(true);
      setTimeout(() => {
        setVisible(false);
        document.body.style.overflow = "";
        sessionStorage.setItem("loaded", "1");
      }, 600);
    }, 2200);

    return () => {
      clearTimeout(fadeTimer);
      document.body.style.overflow = "";
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`loading-screen${fading ? " loading-screen-fade" : ""}`}>
      <div className="loading-logo">
        <div className="loading-icon">
          {/* Pizza icon */}
          <svg viewBox="0 0 64 64" width="52" height="52" fill="none">
            <circle cx="32" cy="32" r="28" fill="rgba(245,158,11,0.15)" stroke="rgba(245,158,11,0.4)" strokeWidth="1.5" />
            <circle cx="32" cy="32" r="22" fill="rgba(192,57,43,0.2)" />
            <circle cx="32" cy="32" r="22" stroke="rgba(245,158,11,0.3)" strokeWidth="1" />
            {/* Slice lines */}
            <line x1="32" y1="10" x2="32" y2="54" stroke="rgba(245,158,11,0.5)" strokeWidth="1" />
            <line x1="10" y1="32" x2="54" y2="32" stroke="rgba(245,158,11,0.5)" strokeWidth="1" />
            <line x1="16" y1="16" x2="48" y2="48" stroke="rgba(245,158,11,0.3)" strokeWidth="1" />
            <line x1="48" y1="16" x2="16" y2="48" stroke="rgba(245,158,11,0.3)" strokeWidth="1" />
            {/* Mozzarella blobs */}
            <circle cx="32" cy="22" r="4" fill="rgba(245,235,210,0.7)" />
            <circle cx="22" cy="36" r="3.5" fill="rgba(245,235,210,0.7)" />
            <circle cx="42" cy="36" r="3.5" fill="rgba(245,235,210,0.7)" />
            <circle cx="32" cy="42" r="3" fill="rgba(245,235,210,0.6)" />
          </svg>
        </div>
        <div className="loading-brand">FORNO NERO</div>
        <div className="loading-sub">La vera pizza napoletana</div>
      </div>
      <div className="loading-bar-track">
        <div className="loading-bar-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="loading-text">Accendiamo il forno...</div>
    </div>
  );
}
