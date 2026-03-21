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

    // Animate progress bar over ~1.8s
    const start = performance.now();
    const duration = 1800;

    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 2);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);

    // Fade out after 2s
    const fadeTimer = setTimeout(() => {
      setFading(true);
      // Unmount after fade animation (0.5s)
      setTimeout(() => {
        setVisible(false);
        document.body.style.overflow = "";
        sessionStorage.setItem("loaded", "1");
      }, 500);
    }, 2000);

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
          <svg viewBox="0 0 24 24" fill="white" width="40" height="40">
            <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
          </svg>
        </div>
        <div className="loading-brand">MECCATRONICA</div>
      </div>
      <div className="loading-bar-track">
        <div className="loading-bar-fill" style={{ width: `${progress}%` }} />
      </div>
      <div className="loading-text">Caricamento in corso...</div>
    </div>
  );
}
