"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Phase = "loading" | "form" | "success" | "error" | "expired" | "used";

export default function RecensionePage() {
  const params = useParams();
  const token = params.token as string;

  const [phase, setPhase] = useState<Phase>("loading");
  const [clientName, setClientName] = useState("");
  const [service, setService] = useState("");
  const [stars, setStars] = useState(0);
  const [hoverStar, setHoverStar] = useState(0);
  const [text, setText] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Valida il token al caricamento della pagina
  useEffect(() => {
    if (!token) return;

    // Verifica il token chiamando l'API con GET per ottenere i dati
    // Usiamo un endpoint dedicato per la validazione token
    fetch(`/api/reviews/token/${token}`)
      .then(async (res) => {
        if (res.status === 404) { setPhase("error"); return; }
        if (res.status === 410) { setPhase("expired"); return; }
        if (res.status === 409) { setPhase("used"); return; }
        if (!res.ok) { setPhase("error"); return; }
        const data = await res.json();
        setClientName(data.client || "");
        setService(data.service || "");
        setPhase("form");
      })
      .catch(() => setPhase("error"));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (stars === 0) { setErrorMsg("Seleziona un voto da 1 a 5 stelle"); return; }
    if (text.trim().length < 10) { setErrorMsg("Scrivi almeno 10 caratteri"); return; }
    if (!vehicle.trim()) { setErrorMsg("Inserisci il modello del tuo veicolo"); return; }

    setSending(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, stars, text: text.trim(), vehicle: vehicle.trim() }),
      });

      if (res.status === 409) { setPhase("used"); return; }
      if (res.status === 410) { setPhase("expired"); return; }
      if (!res.ok) {
        const data = await res.json();
        setErrorMsg(data.error || "Errore nell'invio. Riprova.");
        return;
      }
      setPhase("success");
    } catch {
      setErrorMsg("Errore di connessione. Controlla la rete e riprova.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={pageStyle}>
      <div style={cardStyle}>
        {/* Logo */}
        <div style={logoArea}>
          <div style={logoIcon}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="white">
              <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, letterSpacing: 3, color: "#F0F0F2" }}>MECCATRONICA</div>
            <div style={{ fontSize: 11, color: "rgba(240,240,242,0.45)", letterSpacing: 1 }}>di Maccioni Beniamino</div>
          </div>
        </div>

        {/* LOADING */}
        {phase === "loading" && (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <div style={spinnerStyle} />
          </div>
        )}

        {/* FORM */}
        {phase === "form" && (
          <form onSubmit={handleSubmit}>
            <h1 style={titleStyle}>Lascia la tua recensione</h1>
            <p style={subtitleStyle}>
              Ciao <strong style={{ color: "#F0F0F2" }}>{clientName}</strong>! Come ti è sembrato il nostro servizio per il tuo <strong style={{ color: "var(--red, #E8102E)" }}>{service}</strong>?
            </p>

            {/* Stelle */}
            <div style={{ marginBottom: 24 }}>
              <label style={labelStyle}>Voto</label>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onMouseEnter={() => setHoverStar(s)}
                    onMouseLeave={() => setHoverStar(0)}
                    onClick={() => setStars(s)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontSize: 36,
                      padding: "0 2px",
                      color: s <= (hoverStar || stars) ? "#f59e0b" : "rgba(255,255,255,0.15)",
                      transition: "color 0.15s, transform 0.15s",
                      transform: s <= (hoverStar || stars) ? "scale(1.15)" : "scale(1)",
                    }}
                  >
                    ★
                  </button>
                ))}
              </div>
              {stars > 0 && (
                <p style={{ fontSize: 12, color: "rgba(240,240,242,0.45)", marginTop: 6 }}>
                  {["", "Scarso", "Sufficiente", "Buono", "Ottimo", "Eccellente!"][stars]}
                </p>
              )}
            </div>

            {/* Veicolo */}
            <div style={{ marginBottom: 20 }}>
              <label style={labelStyle}>Il tuo veicolo</label>
              <input
                type="text"
                value={vehicle}
                onChange={(e) => setVehicle(e.target.value)}
                placeholder="es. Fiat 500 2020"
                maxLength={80}
                required
                style={inputStyle}
              />
            </div>

            {/* Testo recensione */}
            <div style={{ marginBottom: 24 }}>
              <label style={labelStyle}>La tua recensione</label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Racconta la tua esperienza (min 10 caratteri)..."
                rows={4}
                maxLength={600}
                required
                style={{ ...inputStyle, resize: "vertical", minHeight: 100 }}
              />
              <p style={{ fontSize: 11, color: "rgba(240,240,242,0.3)", marginTop: 4, textAlign: "right" }}>
                {text.length}/600
              </p>
            </div>

            {errorMsg && (
              <p style={{ color: "#ef4444", fontSize: 13, marginBottom: 16, padding: "10px 14px", background: "rgba(239,68,68,0.08)", borderRadius: 8, border: "1px solid rgba(239,68,68,0.2)" }}>
                {errorMsg}
              </p>
            )}

            <button type="submit" disabled={sending} style={submitBtnStyle}>
              {sending ? "Invio in corso…" : "Invia Recensione"}
            </button>

            <p style={{ fontSize: 11, color: "rgba(240,240,242,0.25)", textAlign: "center", marginTop: 16 }}>
              La recensione sarà visibile dopo approvazione del nostro staff.
            </p>
          </form>
        )}

        {/* SUCCESSO */}
        {phase === "success" && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>⭐</div>
            <h2 style={{ ...titleStyle, color: "#22c55e" }}>Grazie mille!</h2>
            <p style={subtitleStyle}>
              La tua recensione è stata ricevuta e sarà pubblicata dopo una breve verifica del nostro staff.
            </p>
            <Link href="/" style={backLinkStyle}>← Torna al sito</Link>
          </div>
        )}

        {/* TOKEN USATO */}
        {phase === "used" && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✓</div>
            <h2 style={titleStyle}>Recensione già inviata</h2>
            <p style={subtitleStyle}>Hai già lasciato una recensione per questo intervento. Grazie!</p>
            <Link href="/" style={backLinkStyle}>← Torna al sito</Link>
          </div>
        )}

        {/* TOKEN SCADUTO */}
        {phase === "expired" && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>⏱</div>
            <h2 style={titleStyle}>Link scaduto</h2>
            <p style={subtitleStyle}>Il link per la recensione è valido per 30 giorni dalla conclusione del lavoro.</p>
            <Link href="/" style={backLinkStyle}>← Torna al sito</Link>
          </div>
        )}

        {/* ERRORE GENERICO */}
        {phase === "error" && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✗</div>
            <h2 style={titleStyle}>Link non valido</h2>
            <p style={subtitleStyle}>Questo link non è valido. Contattaci se pensi sia un errore.</p>
            <Link href="/" style={backLinkStyle}>← Torna al sito</Link>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Stili ──────────────────────────────────────────────────────────────────────

const pageStyle: React.CSSProperties = {
  minHeight: "100vh",
  background: "#0A0A0C",
  display: "grid",
  placeItems: "center",
  padding: "24px 16px",
  fontFamily: "'Outfit', Arial, sans-serif",
};

const cardStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: 480,
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 24,
  padding: "36px 32px",
  backdropFilter: "blur(24px)",
};

const logoArea: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  marginBottom: 32,
  paddingBottom: 24,
  borderBottom: "1px solid rgba(255,255,255,0.06)",
};

const logoIcon: React.CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: 10,
  background: "#E8102E",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  boxShadow: "0 0 20px rgba(232,16,46,0.4)",
  flexShrink: 0,
};

const titleStyle: React.CSSProperties = {
  fontFamily: "'Bebas Neue', sans-serif",
  fontSize: 26,
  letterSpacing: 1.5,
  color: "#F0F0F2",
  marginBottom: 8,
};

const subtitleStyle: React.CSSProperties = {
  fontSize: 14,
  color: "rgba(240,240,242,0.55)",
  marginBottom: 28,
  lineHeight: 1.6,
};

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  color: "rgba(240,240,242,0.55)",
  letterSpacing: 1,
  textTransform: "uppercase",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12,
  color: "#F0F0F2",
  fontSize: 14,
  outline: "none",
  fontFamily: "'Outfit', Arial, sans-serif",
  boxSizing: "border-box",
  marginTop: 8,
};

const submitBtnStyle: React.CSSProperties = {
  width: "100%",
  padding: "14px",
  background: "#E8102E",
  color: "white",
  border: "none",
  borderRadius: 12,
  fontSize: 15,
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: "0 4px 24px rgba(232,16,46,0.35)",
  letterSpacing: 0.5,
};

const backLinkStyle: React.CSSProperties = {
  display: "inline-block",
  marginTop: 24,
  padding: "10px 24px",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 10,
  color: "rgba(240,240,242,0.55)",
  textDecoration: "none",
  fontSize: 13,
};

const spinnerStyle: React.CSSProperties = {
  width: 36,
  height: 36,
  border: "3px solid rgba(255,255,255,0.08)",
  borderTopColor: "#E8102E",
  borderRadius: "50%",
  animation: "spin 0.8s linear infinite",
  margin: "0 auto",
};
