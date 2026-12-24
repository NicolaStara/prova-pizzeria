"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import Image from "next/image";
import BookingBot from "@/components/BookingBot";
import BookingCalendar from "@/components/BookingCalendar";
import EngineHUD from "@/components/EngineHUD";
import CookieBanner from "@/components/CookieBanner";
import LoadingScreen from "@/components/LoadingScreen";

// ── DATI RISTORANTE ──────────────────────────────────────────────────────────
const RISTORANTE = {
  indirizzo: "Via Toledo 42, 80134 Napoli (NA)",
  telefono: "+39 081 123 4567",
  whatsapp: "39081123456",
  orari: "Mer–Lun 12:00–15:00 · 19:00–00:00 · Chiusi il Martedì",
  piva: "08123456789",
  email: "info@fornonero.it",
  mapsEmbed: "https://maps.google.com/maps?q=40.8358,14.2488&t=&z=17&ie=UTF8&iwloc=&output=embed",
};

// ── PIZZE MENU ───────────────────────────────────────────────────────────────
const MENU = [
  {
    name: "Margherita Classica",
    desc: "Pomodoro San Marzano DOP, Fior di Latte di Agerola, basilico fresco, olio EVO. La semplicità che diventa poesia.",
    price: "€9",
    tag: "Classica",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.2"/><circle cx="8" cy="9" r="1.5" fill="currentColor" opacity="0.3"/><circle cx="16" cy="9" r="1.2" fill="currentColor" opacity="0.3"/><circle cx="12" cy="16" r="1.4" fill="currentColor" opacity="0.3"/></svg>,
  },
  {
    name: "Diavola",
    desc: "Pomodoro, mozzarella fior di latte, salame piccante calabrese, 'nduja, olio al peperoncino. Fuoco in ogni morso.",
    price: "€12",
    tag: "Piccante",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M12 2c0 0-5 4-5 9a5 5 0 0010 0c0-5-5-9-5-9z"/><path d="M9 13c0 2 1.5 3 3 3s3-1 3-3" strokeDasharray="3 2"/></svg>,
  },
  {
    name: "Marinara",
    desc: "Pomodoro San Marzano DOP, aglio fresco, origano selvatico di montagna, olio EVO. La più antica. La più vera.",
    price: "€8",
    tag: "Tradizione",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M7 12h10" strokeWidth="1.2" opacity="0.5"/></svg>,
  },
  {
    name: "Quattro Formaggi",
    desc: "Fior di latte, Gorgonzola DOP, Taleggio, Parmigiano Reggiano stagionato 24 mesi. Un viaggio tra i sapori d'Italia.",
    price: "€14",
    tag: "Gourmet",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>,
  },
  {
    name: "Bufala DOP",
    desc: "Pomodoro fresco di campo, Mozzarella di Bufala Campana DOP, basilico, olio EVO. Freschezza allo stato puro.",
    price: "€15",
    tag: "DOP",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="10" r="2.5" strokeDasharray="2 1.5"/><circle cx="8" cy="14" r="2" strokeDasharray="2 1.5"/><circle cx="16" cy="14" r="2" strokeDasharray="2 1.5"/></svg>,
  },
  {
    name: "Tartufo Nero",
    desc: "Crema di tartufo nero pregiato, mozzarella, funghi porcini, Parmigiano, olio al tartufo. Il lusso nel forno.",
    price: "€18",
    tag: "Speciale",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 8.5c2 2 5 2 7 0M8.5 12c1.5 1.5 5.5 1.5 7 0M9 15.5c1 1 5 1 6 0" strokeWidth="1.2"/></svg>,
  },
];

// ── GALLERY PIZZE (carousel) ─────────────────────────────────────────────────
const PIZZE_GALLERY = [
  { name: "Margherita Verace",  desc: "Pomodoro San Marzano · Fior di Latte · Basilico",  tag: "Classica",   img: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Diavola di Fuoco",   desc: "Salame Piccante · Nduja · Peperoncino fresco",      tag: "Piccante",   img: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Bufala di Stagione", desc: "Mozzarella Bufala DOP · Pomodorini · Basilico",    tag: "DOP",        img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Dal Forno",          desc: "Impasto napoletano · Cottura 90 secondi · 450°C",  tag: "Artigianale",img: "https://images.unsplash.com/photo-1571997478779-2adcbbe9ab2f?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Tartufo Nero",       desc: "Crema Tartufo · Porcini · Parmigiano Reggiano",    tag: "Gourmet",    img: "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Quattro Formaggi",   desc: "Gorgonzola · Taleggio · Parmigiano · Scamorza",   tag: "Gourmet",    img: "https://images.unsplash.com/photo-1604382355076-af4b0eb60143?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Marinara Antica",    desc: "San Marzano DOP · Aglio · Origano · Olio EVO",    tag: "Tradizione", img: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Selezione del Giorno","desc": "L'ispirazione del pizzaiolo · Ingredienti di stagione", tag: "Speciale", img: "https://images.unsplash.com/photo-1585238342024-78d387f4a707?w=600&h=340&fit=crop&auto=format&q=80" },
];

// ── INGREDIENTI SCROLL ───────────────────────────────────────────────────────
const INGR_ROW1 = ["San Marzano DOP", "Fior di Latte", "Grano 00 Caputo", "Lievito Madre", "Mozzarella di Bufala DOP", "Pomodoro Campano", "Olio EVO", "Sale di Cervia", "Basilico Fresco", "Acqua di Sorgente"];
const INGR_ROW2 = ["Nduja Calabrese", "Tartufo Nero", "Funghi Porcini", "Prosciutto Crudo", "Rucola Selvatica", "Gorgonzola DOP", "Taleggio DOP", "Parmigiano Reggiano", "Scamorza Affumicata", "Pesto Genovese"];

// ── STATISTICHE ──────────────────────────────────────────────────────────────
const STATS = [
  { value: 1987, suffix: "", label: "Da quella notte" },
  { value: 500, suffix: "+", label: "Pizze al giorno" },
  { value: 100, suffix: "%", label: "Ingredienti napoletani" },
  { value: 490, suffix: "", label: "Stelle su Google", short: "4.9/5" },
];

// ── TESTIMONIANZE ────────────────────────────────────────────────────────────
const TESTIMONIALS = [
  { stars: 5, text: "La migliore pizza che abbia mai mangiato fuori Napoli. Cornicione perfetto, pomodoro straordinario, impasto leggero come una nuvola. Tornerò presto.", author: "Matteo R.", table: "Tavolo per 2", initials: "MR" },
  { stars: 5, text: "Il tartufo è divino. La crosta è croccante e leggera allo stesso tempo. I miei ospiti sono rimasti a bocca aperta. Un'esperienza gastronomica unica.", author: "Chiara V.", table: "Tavolo per 4", initials: "CV" },
  { stars: 5, text: "Finalmente una vera pizzeria napoletana. La marinara è semplicemente perfetta — aglio, origano, olio. Tre ingredienti, un capolavoro.", author: "Luca M.", table: "Tavolo per 2", initials: "LM" },
  { stars: 5, text: "Ambiente incredibile, pizze buonissime e servizio impeccabile. La bufala DOP è straordinaria. Prenotazione facilissima via WhatsApp. 10/10.", author: "Sofia P.", table: "Tavolo per 6", initials: "SP" },
];

// ── COMPONENTI ───────────────────────────────────────────────────────────────

function TiltCard({ children, className = "", style = {} }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width  - 0.5;
    const y = (e.clientY - r.top)  / r.height - 0.5;
    el.style.transition = "transform 0.1s ease";
    el.style.transform = `perspective(900px) rotateX(${-y * 10}deg) rotateY(${x * 10}deg) translateZ(8px)`;
    const spot = el.querySelector<HTMLElement>(".tilt-spot");
    if (spot) {
      spot.style.opacity = "1";
      spot.style.background = `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, rgba(245,158,11,0.12) 0%, transparent 65%)`;
    }
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = "transform 0.5s cubic-bezier(0.23,1,0.32,1)";
    el.style.transform = "perspective(900px) rotateX(0) rotateY(0) translateZ(0)";
    const spot = el.querySelector<HTMLElement>(".tilt-spot");
    if (spot) spot.style.opacity = "0";
  };
  return (
    <div ref={ref} className={`tilt-wrap ${className}`} style={{ ...style, willChange: "transform", transformStyle: "preserve-3d" }} onMouseMove={onMove} onMouseLeave={onLeave}>
      <div className="tilt-spot" />
      {children}
    </div>
  );
}

function MagneticButton({ children, className, onClick, style }: { children: React.ReactNode; className?: string; onClick?: () => void; style?: React.CSSProperties }) {
  const ref = useRef<HTMLButtonElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * 0.25;
    const y = (e.clientY - r.top - r.height / 2) * 0.25;
    el.style.transform = `translate(${x}px, ${y}px)`;
  };
  const onLeave = () => { if (ref.current) ref.current.style.transform = "translate(0,0)"; };
  return (
    <button ref={ref} className={className} onClick={onClick} style={{ ...style, transition: "transform 0.3s ease" }} onMouseMove={onMove} onMouseLeave={onLeave}>
      {children}
    </button>
  );
}

function CounterStat({ value, suffix, label, short }: { value: number; suffix: string; label: string; short?: string }) {
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started) {
        setStarted(true);
        const duration = 1800;
        const start = performance.now();
        const animate = (now: number) => {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          setCount(Math.round(eased * value));
          if (t < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }
    }, { threshold: 0.5 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value, started]);

  const display = short && count >= value ? short : (count >= 1000 ? count.toLocaleString("it-IT") : count.toString());
  return (
    <div ref={ref} className="stat-item reveal">
      <div className="stat-number">{display}{suffix}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function IngredientiScroll() {
  const row1 = [...INGR_ROW1, ...INGR_ROW1];
  const row2 = [...INGR_ROW2, ...INGR_ROW2];
  return (
    <section className="brands-section">
      <div className="brands-label">Ingredienti selezionati · solo il meglio di Napoli e d&apos;Italia</div>
      <div className="brands-track-wrap">
        <div className="brands-track brands-fwd">
          {row1.map((b, i) => <span className="brand-pill" key={i}>{b}</span>)}
        </div>
        <div className="brands-track brands-rev">
          {row2.map((b, i) => <span className="brand-pill" key={i}>{b}</span>)}
        </div>
      </div>
    </section>
  );
}

function GalleryCarousel() {
  const [active, setActive] = useState(0);
  const N = PIZZE_GALLERY.length;
  const ANGLE = 360 / N;
  const RADIUS = 370;
  const go = useCallback((dir: 1 | -1) => setActive((a) => (a + dir + N) % N), [N]);

  return (
    <section className="works-section">
      <div className="works-header reveal">
        <div>
          <div className="section-label">Galleria</div>
          <h2 className="section-title">LE NOSTRE <span className="accent">PIZZE</span></h2>
        </div>
        <div className="works-nav">
          <button className="works-arrow" onClick={() => go(-1)} aria-label="Precedente">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
          </button>
          <span className="works-counter">{active + 1} / {N}</span>
          <button className="works-arrow" onClick={() => go(1)} aria-label="Successivo">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 6 15 12 9 18" /></svg>
          </button>
        </div>
      </div>
      <div className="works-scene">
        <div className="works-ring" style={{ transform: `rotateY(${-active * ANGLE}deg)` }}>
          {PIZZE_GALLERY.map((p, i) => (
            <div
              key={p.name}
              className={`work-card-3d${i === active ? " active" : ""}`}
              style={{ transform: `rotateY(${i * ANGLE}deg) translateZ(${RADIUS}px)` }}
              onClick={() => setActive(i)}
            >
              <div className="work-card-img">
                <Image src={p.img} alt={p.name} fill sizes="(max-width: 768px) 90vw, 560px" style={{ objectFit: "cover" }} loading="lazy" />
                <div className="work-card-img-overlay" />
                <div className="work-card-tag">{p.tag}</div>
              </div>
              <div className="work-card-body">
                <div className="work-card-number">0{i + 1}</div>
                <div className="work-card-name">{p.name}</div>
                <div className="work-card-desc">{p.desc}</div>
              </div>
              <div className="work-card-bar" />
            </div>
          ))}
        </div>
      </div>
      <div className="works-dots">
        {PIZZE_GALLERY.map((_, i) => (
          <button key={i} className={`works-dot${i === active ? " active" : ""}`} onClick={() => setActive(i)} />
        ))}
      </div>
    </section>
  );
}

function ScrollProgress() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      setPct((window.scrollY / (doc.scrollHeight - doc.clientHeight)) * 100);
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return <div className="scroll-progress" style={{ width: `${pct}%` }} />;
}

// ── MAIN PAGE ─────────────────────────────────────────────────────────────────
interface LiveReview {
  id: string; stars: number; text: string; vehicle: string; client: string; service: string;
}

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [liveReviews, setLiveReviews] = useState<LiveReview[]>([]);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const heroVisualRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () =>
      fetch("/api/reviews")
        .then((r) => r.json())
        .then((data) => { if (Array.isArray(data)) setLiveReviews(data); })
        .catch(() => {});
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("visible")),
      { threshold: 0.12 }
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let rafId: number;
    const onScroll = () => {
      rafId = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight) {
          if (heroContentRef.current) heroContentRef.current.style.transform = `translateY(${y * 0.3}px)`;
          if (heroVisualRef.current) heroVisualRef.current.style.transform = `translateY(${y * 0.12 + 75}px)`;
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(rafId); };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("nav") && !target.closest(".mobile-menu")) setMobileMenuOpen(false);
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [mobileMenuOpen]);

  const openBot = () => window.dispatchEvent(new CustomEvent("open-booking-bot"));

  return (
    <>
      <LoadingScreen />
      <ScrollProgress />
      <div className="ambient" />
      <div className="grain" />

      {/* ── NAV ── */}
      <nav aria-label="Navigazione principale">
        <a href="#" className="logo">
          <div className="logo-icon">
            {/* Pizza icon */}
            <svg viewBox="0 0 24 24" fill="white" width="22" height="22">
              <circle cx="12" cy="12" r="9" fill="none" stroke="white" strokeWidth="1.5"/>
              <circle cx="12" cy="12" r="6" fill="rgba(255,255,255,0.15)"/>
              <circle cx="9.5" cy="10" r="1.5" fill="white" opacity="0.9"/>
              <circle cx="14.5" cy="9.5" r="1.2" fill="white" opacity="0.9"/>
              <circle cx="12" cy="14.5" r="1.3" fill="white" opacity="0.9"/>
            </svg>
          </div>
          <div className="logo-wrap">
            <span className="logo-text">FORNO NERO</span>
            <span className="logo-sub">dal 1987 · Napoli</span>
          </div>
        </a>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <ul className="nav-links">
            <li><a href="#menu">Menu</a></li>
            <li><a href="#storia">La Nostra Storia</a></li>
            <li><a href="#contatti">Trovaci</a></li>
          </ul>
          <MagneticButton className="nav-cta" onClick={openBot}>Prenota un Tavolo</MagneticButton>
          <button
            className="hamburger-btn"
            onClick={(e) => { e.stopPropagation(); setMobileMenuOpen((v) => !v); }}
            aria-label={mobileMenuOpen ? "Chiudi menu" : "Apri menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen
              ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            }
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div className="mobile-menu">
          <a href="#menu" className="mobile-menu-link" onClick={() => setMobileMenuOpen(false)}>Menu</a>
          <a href="#storia" className="mobile-menu-link" onClick={() => setMobileMenuOpen(false)}>La Nostra Storia</a>
          <a href="#contatti" className="mobile-menu-link" onClick={() => setMobileMenuOpen(false)}>Trovaci</a>
          <button className="mobile-menu-link mobile-menu-cta" onClick={() => { setMobileMenuOpen(false); openBot(); }}>
            Prenota un Tavolo
          </button>
        </div>
      )}

      <a href="#main-content" className="skip-link">Vai al contenuto principale</a>

      <main id="main-content">

        {/* ── HERO ── */}
        <section className="hero">
          <div className="hero-content" ref={heroContentRef}>
            <div className="hero-badge">
              <span className="dot" />
              Forno a legna · 450°C · 90 secondi
            </div>
            <div className="hero-eyebrow">
              <span className="hero-eyebrow-name">FORNO NERO</span>
              <div className="hero-eyebrow-divider" />
              <span className="hero-eyebrow-sub">Napoli · dal 1987</span>
            </div>
            <h1>NAPOLI NEL CUORE<br />FUOCO NELLE <span className="accent">MANI</span></h1>
            <p>Impasto a lievitazione naturale 48 ore, ingredienti DOP, forno a legna che tocca i 450°C. Ogni pizza è un atto d'amore verso la tradizione napoletana.</p>
            <div className="hero-actions">
              <MagneticButton className="btn-primary" onClick={openBot}>Prenota un Tavolo</MagneticButton>
              <a href="#menu" className="btn-glass">Scopri il Menu</a>
            </div>
          </div>

          {/* Hero Visual — anelli stile pizza + PizzaScene 3D */}
          <div className="hero-visual" ref={heroVisualRef} style={{ position: "relative" }}>
            {/* Anelli decorativi */}
            <div className="pizza-ring r1" />
            <div className="pizza-ring r2" />
            <div className="pizza-ring r3" />
            <div className="pizza-ring r4" />
            <div className="pizza-ring r5" />
            <div className="pizza-pulse" />
            {/* Punti luminosi */}
            <div className="pizza-dot ed1" />
            <div className="pizza-dot ed2" />
            <div className="pizza-dot ed5" />
            {/* Scena 3D pizza */}
            <div style={{ position: "absolute", inset: "80px" }}>
              <EngineHUD />
            </div>
          </div>
        </section>

        {/* ── STATS ── */}
        <div className="stats-bar">
          {STATS.map((s) => <CounterStat key={s.label} {...s} />)}
        </div>

        {/* ── MENU ── */}
        <section className="services" id="menu">
          <div className="section-header reveal">
            <div className="section-label">La Nostra Cucina</div>
            <h2 className="section-title">IL NOSTRO <span className="accent">MENU</span></h2>
          </div>
          <div className="services-grid">
            {MENU.map((m) => (
              <TiltCard key={m.name} className="glass-card reveal service-tilt">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                  <div className="card-icon">{m.icon}</div>
                  <span style={{ fontFamily: "var(--font-bebas)", fontSize: 22, color: "var(--amber)", letterSpacing: 1 }}>{m.price}</span>
                </div>
                <h3>{m.name}</h3>
                <p>{m.desc}</p>
                <div style={{ marginTop: 14, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 2, color: "var(--amber)", fontWeight: 600, background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)", borderRadius: 100, padding: "3px 10px" }}>{m.tag}</span>
                  <button className="service-cta" onClick={openBot}>ORDINA →</button>
                </div>
              </TiltCard>
            ))}
          </div>
        </section>

        {/* ── INGREDIENTI SCROLL ── */}
        <IngredientiScroll />

        {/* ── GALLERY 3D CAROUSEL ── */}
        <GalleryCarousel />

        {/* ── 3D PIZZA SECTION ── */}
        <section style={{
          position: "relative", zIndex: 1, padding: "80px 40px",
          display: "flex", flexDirection: "column", alignItems: "center", gap: 40,
        }}>
          <div className="section-header reveal" style={{ marginBottom: 0 }}>
            <div className="section-label">Esplora</div>
            <h2 className="section-title">LA <span className="accent">NOSTRA PIZZA</span></h2>
            <p style={{ marginTop: 12, fontSize: 14, color: "var(--text-muted)", letterSpacing: 1 }}>Passa sopra per esplorarla · fatta di ingredienti veri</p>
          </div>
          <div style={{
            width: "100%",
            maxWidth: 700,
            height: 480,
            position: "relative",
          }}>
            {/* Glow ambientale */}
            <div style={{
              position: "absolute",
              inset: "25%",
              background: "radial-gradient(circle, rgba(245,158,11,0.12) 0%, transparent 70%)",
              pointerEvents: "none",
              zIndex: 0,
            }} />
            <div style={{ position: "relative", width: "100%", height: "100%", zIndex: 1 }}>
              <EngineHUD />
            </div>
          </div>
          {/* Labels ingredienti */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", maxWidth: 600 }}>
            {["San Marzano DOP", "Fior di Latte", "Basilico Fresco", "Lievito Madre", "Grano 00 Caputo"].map((tag) => (
              <span key={tag} style={{
                padding: "6px 14px",
                background: "rgba(245,158,11,0.07)",
                border: "1px solid rgba(245,158,11,0.18)",
                borderRadius: 100,
                fontSize: 12,
                color: "rgba(245,158,11,0.85)",
                letterSpacing: 0.5,
              }}>{tag}</span>
            ))}
          </div>
        </section>

        {/* ── STORIA ── */}
        <section className="about-section" id="storia">
          <div className="about-wrapper reveal">
            <div className="about-visual">
              <div className="about-badge-big">
                {/* Pizza icon grande */}
                <svg width="70" height="70" viewBox="0 0 64 64" fill="none">
                  <circle cx="32" cy="32" r="26" stroke="var(--amber)" strokeWidth="1.5" />
                  <circle cx="32" cy="32" r="20" fill="rgba(245,158,11,0.08)" />
                  <circle cx="32" cy="32" r="20" stroke="rgba(245,158,11,0.3)" strokeWidth="1" />
                  <line x1="32" y1="12" x2="32" y2="52" stroke="rgba(245,158,11,0.4)" strokeWidth="1"/>
                  <line x1="12" y1="32" x2="52" y2="32" stroke="rgba(245,158,11,0.4)" strokeWidth="1"/>
                  <line x1="18" y1="18" x2="46" y2="46" stroke="rgba(245,158,11,0.25)" strokeWidth="1"/>
                  <line x1="46" y1="18" x2="18" y2="46" stroke="rgba(245,158,11,0.25)" strokeWidth="1"/>
                  <circle cx="32" cy="24" r="4.5" fill="rgba(245,220,180,0.7)"/>
                  <circle cx="23" cy="37" r="4" fill="rgba(245,220,180,0.7)"/>
                  <circle cx="41" cy="37" r="4" fill="rgba(245,220,180,0.7)"/>
                </svg>
              </div>
              <div className="about-stats-row">
                <div className="about-stat"><span className="about-stat-num">37+</span><span className="about-stat-label">Anni</span></div>
                <div className="about-stat"><span className="about-stat-num">500+</span><span className="about-stat-label">Pizze/giorno</span></div>
                <div className="about-stat"><span className="about-stat-num">4.9</span><span className="about-stat-label">Stelle</span></div>
              </div>
            </div>
            <div className="about-text">
              <div className="section-label">Chi Siamo</div>
              <h2 className="about-title">UN FORNO, UNA FAMIGLIA, <span className="accent">37 ANNI</span> DI TRADIZIONE</h2>
              <p>Forno Nero nasce nel 1987 da un&apos;intuizione semplice: fare la pizza come si faceva una volta, senza compromessi. Nessun lievito di birra, nessun ingrediente industriale, nessuna fretta.</p>
              <p>Oggi, tre generazioni dopo, lo stesso forno a legna che ha cotto la prima pizza cuoce ancora le nostre. La ricetta dell&apos;impasto non è cambiata. Né la passione.</p>
              <div className="about-values">
                {["Forno a legna 450°C", "Lievitazione 48 ore", "Ingredienti DOP e IGP", "Tre generazioni"].map((v) => (
                  <div className="about-value" key={v}>
                    <div className="about-value-icon">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M9 12l2 2 4-4"/></svg>
                    </div>
                    <span>{v}</span>
                  </div>
                ))}
              </div>
              <div className="about-timeline">
                {[
                  { year: "1987", text: "Apertura del Forno Nero in Via Toledo" },
                  { year: "1995", text: "Riconoscimento AVPN — Associazione Verace Pizza Napoletana" },
                  { year: "2010", text: "500 pizze al giorno: il forno gira senza sosta" },
                  { year: "2024", text: "Tre generazioni, stesso impasto, stesso fuoco" },
                ].map((item, i) => (
                  <div className="timeline-item reveal" key={i}>
                    <div className="timeline-year">{item.year}</div>
                    <div className="timeline-dot" />
                    <div className="timeline-text">{item.text}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── TESTIMONIANZE ── */}
        <section className="testimonials-section">
          <div className="section-header reveal">
            <div className="section-label">Recensioni</div>
            <h2 className="section-title">COSA DICONO I <span className="accent">CLIENTI</span></h2>
          </div>
          <div className="testimonials-grid">
            {(liveReviews.length > 0 ? liveReviews.map((r) => ({
              stars: r.stars,
              text: r.text,
              author: r.client,
              table: r.vehicle,
              initials: r.client.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(),
              verified: true,
            })) : TESTIMONIALS.map((t) => ({ ...t, verified: false }))).map((t, i) => (
              <TiltCard key={i} className="testimonial-card reveal">
                <div className="testimonial-stars">{"★".repeat(t.stars)}</div>
                <p>&ldquo;{t.text}&rdquo;</p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">{t.initials}</div>
                  <div>
                    <strong>{t.author}</strong>
                    <span>{t.table}</span>
                    {t.verified && (
                      <span style={{ display: "block", fontSize: 10, color: "#22c55e", marginTop: 2, letterSpacing: 0.5 }}>
                        ✓ Recensione verificata
                      </span>
                    )}
                  </div>
                </div>
              </TiltCard>
            ))}
          </div>
        </section>

        {/* ── PRENOTAZIONE ── */}
        <BookingCalendar />

        {/* ── CONTATTI ── */}
        <section className="contact-section" id="contatti">
          <div className="section-header reveal">
            <div className="section-label">Trovaci</div>
            <h2 className="section-title">VIENI A <span className="accent">NAPOLI</span></h2>
          </div>
          <div className="contact-wrapper reveal">
            <form className="contact-form" onSubmit={(e) => {
              e.preventDefault();
              const f = e.target as HTMLFormElement;
              const d = new FormData(f);
              const text = encodeURIComponent(`Messaggio da ${d.get("name")}\nTel: ${d.get("phone")}\n\n${d.get("message")}`);
              window.open(`https://wa.me/${RISTORANTE.whatsapp}?text=${text}`, "_blank");
              f.reset();
            }}>
              <h3 className="contact-form-title">Scrivici su WhatsApp</h3>
              <div className="contact-field">
                <label htmlFor="cn">Nome</label>
                <input type="text" id="cn" name="name" placeholder="Il tuo nome" required />
              </div>
              <div className="contact-field">
                <label htmlFor="cp">Telefono</label>
                <input type="tel" id="cp" name="phone" placeholder="+39 000 000 0000" required />
              </div>
              <div className="contact-field">
                <label htmlFor="cm">Messaggio</label>
                <textarea id="cm" name="message" rows={4} placeholder="Prenotazione, domande sul menu, allergie..." required />
              </div>
              <button type="submit" className="btn-primary" style={{ width: "100%" }}>Invia su WhatsApp →</button>
            </form>

            <div className="contact-right">
              <div className="contact-info-cards">
                {[
                  {
                    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>,
                    label: "Indirizzo", value: RISTORANTE.indirizzo,
                  },
                  {
                    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>,
                    label: "Telefono", value: RISTORANTE.telefono, href: `tel:${RISTORANTE.telefono}`,
                  },
                  {
                    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>,
                    label: "Orari", value: RISTORANTE.orari,
                  },
                  {
                    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
                    label: "Email", value: RISTORANTE.email, href: `mailto:${RISTORANTE.email}`,
                  },
                ].map((c) => (
                  <div className="contact-info-card" key={c.label}>
                    <div className="contact-info-icon">{c.icon}</div>
                    <div>
                      <strong>{c.label}</strong>
                      {c.href
                        ? <a href={c.href} style={{ color: "var(--text-secondary)", textDecoration: "none", fontSize: 13, fontWeight: 300 }}>{c.value}</a>
                        : <span>{c.value}</span>
                      }
                    </div>
                  </div>
                ))}
              </div>
              <div className="contact-map">
                <iframe
                  src={RISTORANTE.mapsEmbed}
                  width="100%" height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Forno Nero posizione"
                />
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* ── FOOTER ── */}
      <footer>
        <div className="footer-left">
          <span className="footer-copy">© {new Date().getFullYear()} Forno Nero · P.IVA {RISTORANTE.piva}</span>
          <span className="footer-address">{RISTORANTE.indirizzo}</span>
        </div>
        <div className="footer-links">
          <a href="/privacy">Privacy Policy</a>
          <a href="/cookie">Cookie Policy</a>
          <a href="/termini">Termini</a>
          <a href="/admin" className="footer-admin">Admin</a>
        </div>
      </footer>

      <BookingBot />
      <CookieBanner />
    </>
  );
}
