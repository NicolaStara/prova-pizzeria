"use client";

import { useRef, useState, useCallback } from "react";
import Image from "next/image";

const SLIDERS = [
  {
    label: "Restauro Carrozzeria",
    before: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&h=380&fit=crop&auto=format&q=80",
    after:  "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=600&h=380&fit=crop&auto=format&q=80",
  },
  {
    label: "Revisione Motore",
    before: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=600&h=380&fit=crop&auto=format&q=80",
    after:  "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=600&h=380&fit=crop&auto=format&q=80",
  },
  {
    label: "Detailing Completo",
    before: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&h=380&fit=crop&auto=format&q=80",
    after:  "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600&h=380&fit=crop&auto=format&q=80",
  },
];

function Slider({ before, after, label }: { before: string; after: string; label: string }) {
  const [pos, setPos] = useState(50); // 0–100
  const dragging = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const getPos = useCallback((clientX: number) => {
    const el = wrapRef.current;
    if (!el) return 50;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    return Math.min(100, Math.max(0, (x / rect.width) * 100));
  }, []);

  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    dragging.current = true;

    const onMove = (ev: MouseEvent) => {
      if (!dragging.current) return;
      setPos(getPos(ev.clientX));
    };
    const onUp = () => {
      dragging.current = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    dragging.current = true;
    const onMove = (ev: TouchEvent) => {
      if (!dragging.current) return;
      setPos(getPos(ev.touches[0].clientX));
    };
    const onEnd = () => {
      dragging.current = false;
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
  };

  return (
    <div className="ba-slider-wrap">
      <div ref={wrapRef} className="ba-slider">
        {/* Before image */}
        <div className="ba-img ba-img-before">
          <Image src={before} alt={`${label} — Prima`} fill sizes="(max-width: 768px) 90vw, 600px" style={{ objectFit: "cover" }} draggable={false} />
        </div>

        {/* After image (clipped) */}
        <div
          className="ba-img ba-img-after"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <Image src={after} alt={`${label} — Dopo`} fill sizes="(max-width: 768px) 90vw, 600px" style={{ objectFit: "cover" }} draggable={false} />
        </div>

        {/* Labels */}
        <span className="ba-label ba-label-before">Prima</span>
        <span className="ba-label ba-label-after">Dopo</span>

        {/* Handle */}
        <div
          className="ba-handle"
          style={{ left: `${pos}%` }}
          onMouseDown={onMouseDown}
          onTouchStart={onTouchStart}
        >
          <div className="ba-handle-line" />
          <div className="ba-handle-circle">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="9 6 15 12 9 18" />
            </svg>
          </div>
        </div>
      </div>
      <div className="ba-slider-label">{label}</div>
    </div>
  );
}

export default function BeforeAfter() {
  return (
    <section className="ba-section">
      <div className="section-header reveal">
        <div className="section-label">Risultati Reali</div>
        <div className="section-title">PRIMA E <span className="accent">DOPO</span></div>
      </div>
      <div className="ba-grid">
        {SLIDERS.map((s) => (
          <Slider key={s.label} before={s.before} after={s.after} label={s.label} />
        ))}
      </div>
    </section>
  );
}
