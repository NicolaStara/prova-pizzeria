"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import Image from "next/image";
import BookingBot from "@/components/BookingBot";
import BookingCalendar from "@/components/BookingCalendar";
import EngineHUD from "@/components/EngineHUD";
import CookieBanner from "@/components/CookieBanner";
import LoadingScreen from "@/components/LoadingScreen";
import BeforeAfter from "@/components/BeforeAfter";

// ── DATI OFFICINA ──────────────────────────────────────────────────────────
const OFFICINA = {
  indirizzo: "Via Andromeda 14, 09016 Iglesias (SU)",
  telefono: "+39 347 793 8753",
  whatsapp: "393477938753",
  orari: "Lun–Ven 8:00–18:30 · Sab 8:00–13:00",
  piva: "03983600929",
  email: "maccionibeniamino@gmail.com",
  mapsEmbed: "https://maps.google.com/maps?q=39.2924738,8.5723516&t=&z=17&ie=UTF8&iwloc=&output=embed",
};

// ── DATI ──────────────────────────────────────────────────────────────────
const WORKS = [
  { name: "Fiat 500",             desc: "Tagliando completo + distribuzione",    tag: "Tagliando",   img: "https://images.unsplash.com/photo-1570733577524-3a047079e80d?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Alfa Romeo Giulia",    desc: "Diagnosi centralina + rimappatura ECU", tag: "Diagnostica", img: "https://images.unsplash.com/photo-1590168066059-eef47acbd9e2?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Volkswagen Golf",      desc: "Sostituzione cinghia distribuzione",    tag: "Motore",      img: "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Ford Focus",           desc: "Riparazione impianto elettrico",        tag: "Elettrica",   img: "https://images.unsplash.com/photo-1489824904134-891ab64532f1?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Renault Clio",         desc: "Sostituzione freni e pastiglie",        tag: "Freni",       img: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Dacia Duster",         desc: "Tagliando + pneumatici invernali",      tag: "Tagliando",   img: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "BMW Serie 3",          desc: "Revisione sospensioni + assetto",       tag: "Assetto",     img: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=600&h=340&fit=crop&auto=format&q=80" },
  { name: "Toyota Corolla",       desc: "Diagnosi sistema ibrido + tagliando",   tag: "Ibrido",      img: "https://images.unsplash.com/photo-1621993202228-cb4e77f4f9a8?w=600&h=340&fit=crop&auto=format&q=80" },
];

const BRANDS_ROW1 = ["Fiat", "Alfa Romeo", "Lancia", "Jeep", "Ford", "Renault", "Peugeot", "Citroën", "Opel", "Volkswagen"];
const BRANDS_ROW2 = ["Audi", "BMW", "Mercedes", "Skoda", "Toyota", "Nissan", "Hyundai", "Kia", "Dacia", "Seat"];

const STATS = [
  { value: 25, suffix: "+", label: "Anni di Esperienza" },
  { value: 12000, suffix: "+", label: "Veicoli Riparati", short: "12K" },
  { value: 98, suffix: "%", label: "Clienti Soddisfatti" },
  { value: 48, suffix: "h", label: "Consegna Media" },
];

const SERVICES = [
  {
    title: "Tagliando Completo",
    desc: "Manutenzione programmata con componenti originali. Ogni bullone controllato, ogni fluido sostituito.",
    service: "Tagliando",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M4.8 19.2L15.6 8.4L18 3.6C19.2 2.4 21.6 2.4 21.6 4.8L20.4 6L18 8.4" /><rect x="2.88" y="17.28" width="3.6" height="3.6" rx="0.48" transform="rotate(-45 4.8 19.2)" fill="currentColor" opacity="0.2" /></svg>,
  },
  {
    title: "Preparazione Sportiva",
    desc: "Mappatura centralina, assetto racing, scarichi performance. Liberiamo la bestia nascosta.",
    service: "Preparazione Sportiva",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M7.2 19.2V6C7.2 3.6 9.6 2.88 12 2.88C14.4 2.88 16.8 3.6 16.8 6V10.8" /><line x1="7.2" y1="8.4" x2="16.8" y2="8.4" /><circle cx="12" cy="15.6" r="2.88" strokeDasharray="3 2" /></svg>,
  },
  {
    title: "Impianto Elettrico",
    desc: "Diagnostica avanzata, riparazione centraline, installazione sistemi. Corrente sotto controllo.",
    service: "Impianto Elettrico",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="13.2,2.4 7.2,12 10.8,12 9.6,21.6 16.8,10.8 13.2,10.8" /></svg>,
  },
  {
    title: "Pneumatici & Assetto",
    desc: "Convergenza computerizzata, bilanciatura laser, pneumatici premium. Aderenza totale.",
    service: "Pneumatici & Assetto",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="8.4" /><circle cx="12" cy="12" r="4.8" strokeDasharray="4 3" /><circle cx="12" cy="12" r="1.92" fill="currentColor" opacity="0.3" /></svg>,
  },
  {
    title: "Freni & Sospensioni",
    desc: "Dischi, pastiglie, ammortizzatori. Quando la sicurezza non è un'opzione ma una certezza.",
    service: "Freni & Sospensioni",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="8.4" strokeDasharray="8 4" /><circle cx="12" cy="12" r="4.8" /><rect x="8.4" y="7.2" width="7.2" height="2.4" rx="0.48" fill="currentColor" opacity="0.2" /></svg>,
  },
  {
    title: "Revisione & Collaudo",
    desc: "Revisione ministeriale, collaudo GPL/metano. Conformità garantita, zero sorprese.",
    service: "Revisione & Collaudo",
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2.88L19.68 6.72V13.2C19.68 16.8 15.6 19.68 12 21.6C8.4 19.68 4.32 16.8 4.32 13.2V6.72Z" /><path d="M9.12 12.48L11.28 14.88L15.6 9.6" /></svg>,
  },
];



const TESTIMONIALS = [
  { stars: 5, text: "Ho portato la mia BMW per un problema alla centralina che nessuno riusciva a risolvere. Beniamino l'ha diagnosticato in mezz'ora. Professionalità incredibile.", author: "Marco R.", vehicle: "BMW Serie 3", initials: "MR" },
  { stars: 5, text: "Tagliando completo con ritiro e consegna in giornata come promesso. Prezzi onesti e lavoro impeccabile. Non cambio più officina.", author: "Laura S.", vehicle: "Fiat 500X", initials: "LS" },
  { stars: 5, text: "Preparazione sportiva sulla mia Golf GTI: mappatura, scarico e assetto. Il risultato è un'altra macchina. Consigliatissimi per chi vuole performance serie.", author: "Andrea G.", vehicle: "VW Golf GTI", initials: "AG" },
  { stars: 5, text: "Revisione e collaudo GPL senza intoppi. Prenotato online, zero coda, tutto fatto in mezza giornata. Finalmente un'officina che rispetta i tempi.", author: "Fabio C.", vehicle: "Dacia Duster GPL", initials: "FC" },
];

// ── COMPONENTE: 3D TILT CARD ───────────────────────────────────────────────
function TiltCard({ children, className = "", style = {} }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width  - 0.5;
    const y = (e.clientY - r.top)  / r.height - 0.5;
    el.style.transition = "transform 0.1s ease";
    el.style.transform = `perspective(900px) rotateX(${-y * 12}deg) rotateY(${x * 12}deg) translateZ(8px)`;
    // spotlight
    const spot = el.querySelector<HTMLElement>(".tilt-spot");
    if (spot) {
      spot.style.opacity = "1";
      spot.style.background = `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, rgba(255,255,255,0.12) 0%, transparent 60%)`;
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

// ── COMPONENTE: MAGNETIC BUTTON ───────────────────────────────────────────
function MagneticButton({ children, className, onClick, style }: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * 0.25;
    const y = (e.clientY - r.top - r.height / 2) * 0.25;
    el.style.transform = `translate(${x}px, ${y}px)`;
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = "translate(0,0)";
  };
  return (
    <button
      ref={ref}
      className={className}
      onClick={onClick}
      style={{ ...style, transition: "transform 0.3s ease" }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {children}
    </button>
  );
}

// ── COMPONENTE: COUNTER ANIMATO ───────────────────────────────────────────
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

  const display = short && count >= value ? short : (count >= 1000 ? `${(count / 1000).toFixed(1)}K` : count.toString());

  return (
    <div ref={ref} className="stat-item reveal">
      <div className="stat-number">{display}{suffix}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

// ── COMPONENTE: INFINITE BRANDS ───────────────────────────────────────────
function InfiniteBrands() {
  const row1 = [...BRANDS_ROW1, ...BRANDS_ROW1];
  const row2 = [...BRANDS_ROW2, ...BRANDS_ROW2];
  return (
    <section className="brands-section">
      <div className="brands-label">Auto che ripariamo ogni giorno</div>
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

// ── COMPONENTE: WORKS TRUE 3D CAROUSEL ────────────────────────────────────
function WorksCarousel() {
  const [active, setActive] = useState(0);
  const N = WORKS.length;
  const ANGLE = 360 / N;
  const RADIUS = 370;

  const go = useCallback((dir: 1 | -1) => setActive((a) => (a + dir + N) % N), [N]);

  return (
    <section className="works-section">
      <div className="works-header reveal">
        <div>
          <div className="section-label">Portfolio</div>
          <h2 className="section-title">I NOSTRI <span className="accent">LAVORI</span></h2>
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
        <div
          className="works-ring"
          style={{ transform: `rotateY(${-active * ANGLE}deg)` }}
        >
          {WORKS.map((w, i) => (
            <div
              key={w.name}
              className={`work-card-3d${i === active ? " active" : ""}`}
              style={{ transform: `rotateY(${i * ANGLE}deg) translateZ(${RADIUS}px)` }}
              onClick={() => setActive(i)}
            >
              <div className="work-card-img">
                <Image
                  src={w.img}
                  alt={w.name}
                  fill
                  sizes="(max-width: 768px) 90vw, 560px"
                  style={{ objectFit: "cover" }}
                  loading="lazy"
                />
                <div className="work-card-img-overlay" />
                <div className="work-card-tag">{w.tag}</div>
              </div>
              <div className="work-card-body">
                <div className="work-card-number">0{i + 1}</div>
                <div className="work-card-name">{w.name}</div>
                <div className="work-card-desc">{w.desc}</div>
              </div>
              <div className="work-card-bar" />
            </div>
          ))}
        </div>
      </div>

      <div className="works-dots">
        {WORKS.map((_, i) => (
          <button key={i} className={`works-dot${i === active ? " active" : ""}`} onClick={() => setActive(i)} />
        ))}
      </div>
    </section>
  );
}

// ── COMPONENTE: SCROLL PROGRESS ───────────────────────────────────────────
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

// ── MAIN PAGE ─────────────────────────────────────────────────────────────
interface LiveReview {
  id: string;
  stars: number;
  text: string;
  vehicle: string;
  client: string;
  service: string;
}

export default function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [liveReviews, setLiveReviews] = useState<LiveReview[]>([]);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const heroVisualRef = useRef<HTMLDivElement>(null);

  // Fetch recensioni approvate con polling ogni 60s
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

  // Parallax hero effect
  useEffect(() => {
    let rafId: number;
    const onScroll = () => {
      rafId = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight) {
          if (heroContentRef.current) {
            heroContentRef.current.style.transform = `translateY(${y * 0.3}px)`;
          }
          if (heroVisualRef.current) {
            heroVisualRef.current.style.transform = `translateY(${y * 0.15 + 75}px)`;
          }
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafId);
    };
  }, []);

  // Close mobile menu on outside click
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("nav") && !target.closest(".mobile-menu")) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [mobileMenuOpen]);

  const openBot = (service?: string) =>
    window.dispatchEvent(new CustomEvent("open-booking-bot", { detail: { service } }));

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
            <svg viewBox="0 0 24 24"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" /></svg>
          </div>
          <div className="logo-wrap">
            <span className="logo-text">MECCATRONICA</span>
            <span className="logo-sub">di Beniamino Maccioni</span>
          </div>
        </a>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <ul className="nav-links">
            <li><a href="#servizi">Servizi</a></li>
            <li><a href="#chi-siamo">Chi Siamo</a></li>
            <li><a href="#contatti">Contatti</a></li>
          </ul>
          <MagneticButton className="nav-cta" onClick={() => openBot()}>Prenota Ora</MagneticButton>
          <button
            className="hamburger-btn"
            onClick={(e) => { e.stopPropagation(); setMobileMenuOpen((v) => !v); }}
            aria-label={mobileMenuOpen ? "Chiudi menu" : "Apri menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>

      </nav>

      {/* Mobile menu — fuori dalla nav per evitare conflitti flex */}
      {mobileMenuOpen && (
        <div className="mobile-menu">
          <a href="#servizi" className="mobile-menu-link" onClick={() => setMobileMenuOpen(false)}>Servizi</a>
          <a href="#chi-siamo" className="mobile-menu-link" onClick={() => setMobileMenuOpen(false)}>Chi Siamo</a>
          <a href="#contatti" className="mobile-menu-link" onClick={() => setMobileMenuOpen(false)}>Contatti</a>
          <button
            className="mobile-menu-link mobile-menu-cta"
            onClick={() => { setMobileMenuOpen(false); openBot(); }}
          >
            Prenota Ora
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
            Officina Aperta — {OFFICINA.orari.split("·")[0].trim()}
          </div>
          <h1>LA TUA AUTO<br />MERITA IL <span className="accent">MEGLIO</span></h1>
          <p>Meccanica ed elettronica di precisione, diagnostica avanzata e passione per i motori. Maccioni Beniamino e il suo team: affidabilità dal primo bullone all&apos;ultimo sensore.</p>
          <div className="hero-actions">
            <MagneticButton className="btn-primary" onClick={() => openBot()}>Prenota un Intervento</MagneticButton>
            <a href="#servizi" className="btn-glass">Scopri i Servizi</a>
          </div>
        </div>
        <div className="hero-visual" ref={heroVisualRef}>
          <EngineHUD />
        </div>
      </section>

      {/* ── STATS ── */}
      <div className="stats-bar">
        {STATS.map((s) => <CounterStat key={s.label} {...s} />)}
      </div>

      {/* ── SERVICES ── */}
      <section className="services" id="servizi">
        <div className="section-header reveal">
          <div className="section-label">I Nostri Servizi</div>
          <h2 className="section-title">IL NOSTRO <span className="accent">GARAGE</span></h2>
        </div>
        <div className="services-grid">
          {SERVICES.map((s) => (
            <TiltCard key={s.title} className="glass-card reveal service-tilt electric-card">
              <div className="card-icon">{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
              <button className="service-cta" onClick={() => openBot(s.service)}>PRENOTA →</button>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* ── BRANDS ── */}
      <InfiniteBrands />

      {/* ── WORKS ── */}
      <WorksCarousel />

      {/* ── CHI SIAMO ── */}
      <section className="about-section" id="chi-siamo">
        <div className="about-wrapper reveal">
          <div className="about-visual">
            <div className="about-badge-big">
              <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
              </svg>
            </div>
            <div className="about-stats-row">
              <div className="about-stat"><span className="about-stat-num">25+</span><span className="about-stat-label">Anni</span></div>
              <div className="about-stat"><span className="about-stat-num">12K</span><span className="about-stat-label">Veicoli</span></div>
              <div className="about-stat"><span className="about-stat-num">98%</span><span className="about-stat-label">Soddisfatti</span></div>
            </div>
          </div>
          <div className="about-text">
            <div className="section-label">Chi Siamo</div>
            <h2 className="about-title">PASSIONE, PRECISIONE E <span className="accent">25 ANNI</span> DI ESPERIENZA</h2>
            <p>La Meccatronica di Maccioni Beniamino nasce dalla passione per i motori e dalla volontà di offrire un servizio di eccellenza. Dal 2001 ci prendiamo cura delle auto dei nostri clienti con la stessa dedizione del primo giorno.</p>
            <p>Il nostro team combina esperienza artigianale e tecnologia all&apos;avanguardia: diagnostica computerizzata, strumentazione di ultima generazione e aggiornamento costante sulle nuove motorizzazioni ibride ed elettriche.</p>
            <div className="about-values">
              {["Componenti originali", "Preventivi trasparenti", "Garanzia su ogni lavoro", "Ritiro & consegna"].map((v) => (
                <div className="about-value" key={v}>
                  <div className="about-value-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" /><path d="M9 12l2 2 4-4" /></svg>
                  </div>
                  <span>{v}</span>
                </div>
              ))}
            </div>
            <div className="about-timeline">
              {[
                { year: "2001", text: "Apertura officina a Iglesias" },
                { year: "2008", text: "Specializzazione in elettronica auto" },
                { year: "2015", text: "Ampliamento con reparto preparazione sportiva" },
                { year: "2024", text: "Oltre 12.000 veicoli riparati" },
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

      {/* ── BEFORE / AFTER ── */}
      <BeforeAfter />

      {/* ── TESTIMONIALS ── */}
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
            vehicle: r.vehicle,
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
                  <span>{t.vehicle}</span>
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

      {/* ── CALENDAR ── */}
      <BookingCalendar />

      {/* ── CONTATTI ── */}
      <section className="contact-section" id="contatti">
        <div className="section-header reveal">
          <div className="section-label">Contatti</div>
          <h2 className="section-title">VIENI A <span className="accent">TROVARCI</span></h2>
        </div>
        <div className="contact-wrapper reveal">
          <form className="contact-form" onSubmit={(e) => {
            e.preventDefault();
            const f = e.target as HTMLFormElement;
            const d = new FormData(f);
            const text = encodeURIComponent(`Richiesta da ${d.get("name")}\nTel: ${d.get("phone")}\n\n${d.get("message")}`);
            window.open(`https://wa.me/${OFFICINA.whatsapp}?text=${text}`, "_blank");
            f.reset();
          }}>
            <h3 className="contact-form-title">Scrivici un messaggio</h3>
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
              <textarea id="cm" name="message" rows={4} placeholder="Descrivi il problema o il servizio di cui hai bisogno..." required />
            </div>
            <button type="submit" className="btn-primary" style={{ width: "100%" }}>Invia su WhatsApp →</button>
          </form>

          <div className="contact-right">
            <div className="contact-info-cards">
              <div className="contact-info-card">
                <div className="contact-info-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" /><circle cx="12" cy="10" r="3" /></svg>
                </div>
                <div><strong>Indirizzo</strong><span>{OFFICINA.indirizzo}</span></div>
              </div>
              <div className="contact-info-card">
                <div className="contact-info-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" /></svg>
                </div>
                <div><strong>Telefono</strong><a href={`tel:${OFFICINA.telefono}`} style={{ color: "var(--text-secondary)", textDecoration: "none" }}>{OFFICINA.telefono}</a></div>
              </div>
              <div className="contact-info-card">
                <div className="contact-info-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>
                </div>
                <div><strong>Email</strong><a href={`mailto:${OFFICINA.email}`} style={{ color: "var(--text-secondary)", textDecoration: "none" }}>{OFFICINA.email}</a></div>
              </div>
              <div className="contact-info-card">
                <div className="contact-info-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                </div>
                <div><strong>Orari</strong><span>{OFFICINA.orari}</span></div>
              </div>
            </div>
            <div className="contact-map">
              <iframe src={OFFICINA.mapsEmbed} width="100%" height="100%" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="Meccatronica posizione" />
            </div>
          </div>
        </div>
      </section>

      </main>

      {/* ── FOOTER ── */}
      <footer aria-label="Piè di pagina">
        <div className="footer-left">
          <span className="footer-copy">© {new Date().getFullYear()} Meccatronica di Maccioni Beniamino</span>
          <span className="footer-piva">P.IVA {OFFICINA.piva}</span>
          <span className="footer-address">
            <a href={`tel:${OFFICINA.telefono}`} style={{ color: "inherit", textDecoration: "none" }}>{OFFICINA.telefono}</a>
            {" · "}{OFFICINA.indirizzo}
          </span>
        </div>
        <div className="footer-links">
          <a href="/privacy">Privacy Policy</a>
          <a href="/cookie">Cookie Policy</a>
          <a href="/termini">Termini di Servizio</a>
          <a href="/admin" className="footer-admin">Area Riservata</a>
        </div>
      </footer>

      <BookingBot />

      {/* ── MOBILE CTA BAR ── */}
      <div className="mobile-cta-bar">
        <a href={`tel:${OFFICINA.telefono}`} className="mobile-cta-call">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
          Chiama
        </a>
        <button className="mobile-cta-book" onClick={() => openBot()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          Prenota
        </button>
      </div>

      {/* ── WHATSAPP FLOAT ── */}
      <a
        href={`https://wa.me/${OFFICINA.whatsapp}?text=${encodeURIComponent("Ciao! Vorrei informazioni sui vostri servizi.")}`}
        className="whatsapp-float"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contattaci su WhatsApp"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
      </a>

      {/* ── COOKIE BANNER ── */}
      <CookieBanner />
    </>
  );
}
