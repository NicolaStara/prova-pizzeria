"use client";

import { useEffect, useState, useCallback } from "react";

interface Booking {
  id: string;
  date: string;
  time: string;
  service: string;
  client: string;
  phone: string;
  createdAt: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
}

interface Review {
  id: string;
  stars: number;
  text: string;
  vehicle: string;
  client: string;
  service: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

const STATUS: Record<Booking["status"], { label: string; color: string; bg: string }> = {
  pending:   { label: "In attesa",   color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
  confirmed: { label: "Confermato",  color: "#22c55e", bg: "rgba(34,197,94,0.12)" },
  completed: { label: "Completato",  color: "#6b7280", bg: "rgba(107,114,128,0.12)" },
  cancelled: { label: "Annullato",   color: "#ef4444", bg: "rgba(239,68,68,0.12)" },
};

const SERVICES_COLORS: Record<string, string> = {
  "Tagliando Completo": "#3b82f6",
  "Preparazione Sportiva": "#f59e0b",
  "Impianto Elettrico": "#a855f7",
  "Pneumatici & Assetto": "#22c55e",
  "Freni & Sospensioni": "#ef4444",
  "Revisione & Collaudo": "#06b6d4",
};

function getWeekDates(offset: number) {
  const now = new Date();
  const day = now.getDay();
  const mon = new Date(now);
  mon.setDate(now.getDate() - (day === 0 ? 6 : day - 1) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return d.toISOString().split("T")[0];
  });
}

function dayLabel(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString("it-IT", { weekday: "short" });
}

function monthLabel(dates: string[]) {
  const f = new Date(dates[0] + "T00:00:00");
  const l = new Date(dates[6] + "T00:00:00");
  const fm = f.toLocaleDateString("it-IT", { month: "long" });
  const lm = l.toLocaleDateString("it-IT", { month: "long" });
  return fm === lm ? `${fm} ${f.getFullYear()}` : `${fm} – ${lm} ${f.getFullYear()}`;
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}min fa`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h fa`;
  return `${Math.floor(hrs / 24)}g fa`;
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null); // null = loading
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"bookings" | "reviews">("bookings");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [filter, setFilter] = useState<"all" | Booking["status"]>("all");
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  // ── Verifica se già autenticato al mount ──
  useEffect(() => {
    fetch("/api/admin/verify")
      .then((r) => setAuthed(r.ok))
      .catch(() => setAuthed(false));
  }, []);

  const fetch_ = useCallback(async () => {
    try {
      const res = await fetch("/api/bookings");
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch { /* */ }
    finally { setLoading(false); }
  }, []);

  const fetchReviews = useCallback(async () => {
    try {
      const res = await fetch("/api/reviews?all=1");
      const data = await res.json();
      setReviews(Array.isArray(data) ? data : []);
    } catch { /* */ }
    finally { setReviewsLoading(false); }
  }, []);

  useEffect(() => {
    if (authed) { fetch_(); fetchReviews(); }
  }, [authed, fetch_, fetchReviews]);

  // Auto-refresh ogni 30s
  useEffect(() => {
    if (!authed) return;
    const id = setInterval(() => { fetch_(); fetchReviews(); }, 30000);
    return () => clearInterval(id);
  }, [authed, fetch_, fetchReviews]);

  const handleLogin = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        setAuthed(true);
      } else {
        const data = await res.json();
        setLoginError(data.error || "Password errata");
      }
    } catch {
      setLoginError("Errore di connessione");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/verify", { method: "DELETE" });
    setAuthed(false);
    setPassword("");
  };

  const updateStatus = async (id: string, status: Booking["status"]) => {
    await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    fetch_();
  };

  const deleteBooking = async (id: string) => {
    if (!confirm("Eliminare questa prenotazione?")) return;
    await fetch("/api/bookings", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    fetch_();
  };

  const updateReview = async (id: string, status: "approved" | "rejected") => {
    await fetch(`/api/reviews/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchReviews();
  };

  const deleteReview = async (id: string) => {
    if (!confirm("Eliminare questa recensione?")) return;
    await fetch(`/api/reviews/${id}`, { method: "DELETE" });
    fetchReviews();
  };

  const exportCSV = (data: Booking[]) => {
    const headers = ["ID", "Data", "Ora", "Servizio", "Cliente", "Telefono", "Stato", "Creato"];
    const statusLabels: Record<Booking["status"], string> = {
      pending: "In attesa",
      confirmed: "Confermato",
      completed: "Completato",
      cancelled: "Annullato",
    };
    const rows = data.map((b) => [
      b.id,
      b.date,
      b.time,
      b.service,
      b.client,
      b.phone,
      statusLabels[b.status],
      b.createdAt,
    ]);
    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `prenotazioni_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // ── LOADING INIZIALE ──
  if (authed === null) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--dark-1)", display: "grid", placeItems: "center" }}>
        <div style={{ width: 36, height: 36, border: "3px solid var(--red)", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    );
  }

  // ── LOGIN SCREEN ──
  if (!authed) {
    return (
      <div style={loginWrap}>
        <div style={loginCard}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: "var(--red)", display: "grid", placeItems: "center", margin: "0 auto 20px", boxShadow: "0 0 30px var(--red-glow)" }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
            </svg>
          </div>
          <h1 style={{ fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif", fontSize: 28, letterSpacing: 2, textAlign: "center", marginBottom: 4 }}>
            AREA RISERVATA
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", textAlign: "center", marginBottom: 28 }}>
            Inserisci la password per accedere
          </p>
          <form onSubmit={handleLogin}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              style={{ ...pinInput, letterSpacing: 4, fontSize: 18 }}
              autoFocus
              disabled={loginLoading}
            />
            {loginError && (
              <p style={{ fontSize: 12, color: "#ef4444", textAlign: "center", marginBottom: 12, marginTop: -8 }}>
                {loginError}
              </p>
            )}
            <button type="submit" style={loginBtn} disabled={loginLoading}>
              {loginLoading ? "Accesso in corso…" : "Accedi"}
            </button>
          </form>
          <a href="/" style={{ display: "block", textAlign: "center", marginTop: 20, fontSize: 13, color: "var(--text-muted)", textDecoration: "none" }}>
            ← Torna al sito
          </a>
        </div>
      </div>
    );
  }

  // ── DATA ──
  const weekDates = getWeekDates(weekOffset);
  const todayStr = new Date().toISOString().split("T")[0];

  const filtered = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  const stats = {
    today: bookings.filter((b) => b.date === todayStr).length,
    pending: bookings.filter((b) => b.status === "pending").length,
    week: bookings.filter((b) => weekDates.includes(b.date)).length,
    completed: bookings.filter((b) => b.status === "completed").length,
  };

  const recentPending = bookings
    .filter((b) => b.status === "pending")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // ��─ DASHBOARD ──
  return (
    <div style={{ minHeight: "100vh", background: "var(--dark-1)", color: "var(--text-primary)" }}>
      {/* Top bar */}
      <header style={topBar}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--red)", display: "grid", placeItems: "center", boxShadow: "0 0 20px var(--red-glow)" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
              <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
            </svg>
          </div>
          <div>
            <h1 style={{ fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif", fontSize: 22, letterSpacing: 2, lineHeight: 1 }}>
              PANNELLO GESTIONE
            </h1>
            <p style={{ fontSize: 11, color: "var(--text-secondary)" }}>Meccatronica di Maccioni Beniamino</p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button
            onClick={() => exportCSV(bookings)}
            style={{
              ...topLink,
              display: "flex",
              alignItems: "center",
              gap: 6,
              cursor: "pointer",
            }}
            title="Esporta tutte le prenotazioni in CSV"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Esporta CSV
          </button>
          <a href="/" style={topLink}>← Sito</a>
          <button onClick={handleLogout} style={topLink}>Esci</button>
        </div>
      </header>

      <main style={{ padding: "24px 32px", maxWidth: 1300, margin: "0 auto" }}>
        {/* Stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 28 }}>
          {[
            { label: "Oggi", value: stats.today, color: "var(--red)", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg> },
            { label: "In attesa", value: stats.pending, color: "#f59e0b", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg> },
            { label: "Questa settimana", value: stats.week, color: "#3b82f6", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg> },
            { label: "Completati", value: stats.completed, color: "#22c55e", icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg> },
          ].map((s) => (
            <div key={s.label} style={statCard}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                <div>
                  <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 6 }}>{s.label}</div>
                  <div style={{ fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif", fontSize: 40, color: s.color, lineHeight: 1 }}>{s.value}</div>
                </div>
                <span style={{ color: s.color, opacity: 0.5 }}>{s.icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Tab nav */}
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {([
            { key: "bookings", label: "Prenotazioni", count: bookings.length },
            { key: "reviews",  label: "Recensioni",   count: reviews.filter((r) => r.status === "pending").length },
          ] as const).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: "8px 20px",
                fontSize: 13,
                fontWeight: 600,
                borderRadius: 10,
                border: `1px solid ${activeTab === tab.key ? "var(--red)" : "var(--glass-border)"}`,
                background: activeTab === tab.key ? "var(--red)" : "var(--glass-bg)",
                color: activeTab === tab.key ? "white" : "var(--text-secondary)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 8,
                transition: "all 0.2s",
              }}
            >
              {tab.label}
              {tab.count > 0 && (
                <span style={{
                  background: activeTab === tab.key ? "rgba(255,255,255,0.25)" : "var(--red)",
                  color: "white",
                  borderRadius: 100,
                  fontSize: 10,
                  fontWeight: 700,
                  padding: "1px 7px",
                  minWidth: 18,
                  textAlign: "center",
                }}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── REVIEWS TAB ── */}
        {activeTab === "reviews" && (
          <div>
            {reviewsLoading ? (
              <div style={{ padding: 60, textAlign: "center", color: "var(--text-muted)" }}>Caricamento...</div>
            ) : reviews.length === 0 ? (
              <div style={{ ...sideCard, textAlign: "center", padding: 48 }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>⭐</div>
                <p style={{ color: "var(--text-muted)", fontSize: 14 }}>Nessuna recensione ancora ricevuta.</p>
                <p style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 6 }}>Le recensioni arriveranno automaticamente quando completi una prenotazione.</p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
                {reviews.map((r) => {
                  const statusMap = {
                    pending:  { label: "In attesa",  color: "#f59e0b", bg: "rgba(245,158,11,0.12)" },
                    approved: { label: "Approvata",  color: "#22c55e", bg: "rgba(34,197,94,0.12)" },
                    rejected: { label: "Rifiutata",  color: "#ef4444", bg: "rgba(239,68,68,0.12)" },
                  }[r.status];
                  return (
                    <div key={r.id} style={{
                      ...sideCard,
                      borderLeft: `3px solid ${statusMap.color}`,
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                        <div>
                          <div style={{ fontSize: 18, color: "#f59e0b", letterSpacing: 2, lineHeight: 1 }}>
                            {"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)}
                          </div>
                          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                            {new Date(r.createdAt).toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" })}
                          </div>
                        </div>
                        <span style={{ fontSize: 9, padding: "3px 8px", borderRadius: 100, background: statusMap.bg, color: statusMap.color, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>
                          {statusMap.label}
                        </span>
                      </div>

                      <p style={{ fontSize: 13, color: "var(--text-primary)", lineHeight: 1.6, marginBottom: 12, fontStyle: "italic" }}>
                        &ldquo;{r.text}&rdquo;
                      </p>

                      <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 4 }}>
                        <strong style={{ color: "var(--text-primary)" }}>{r.client}</strong> · {r.vehicle}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 14 }}>
                        Servizio: {r.service}
                      </div>

                      <div style={{ display: "flex", gap: 6 }}>
                        {r.status !== "approved" && (
                          <button onClick={() => updateReview(r.id, "approved")} style={{ ...actionBtn, borderColor: "rgba(34,197,94,0.3)", color: "#22c55e", flex: 1, padding: "6px 10px", fontSize: 11 }}>
                            ✓ Approva
                          </button>
                        )}
                        {r.status !== "rejected" && (
                          <button onClick={() => updateReview(r.id, "rejected")} style={{ ...actionBtn, borderColor: "rgba(239,68,68,0.3)", color: "#ef4444", flex: 1, padding: "6px 10px", fontSize: 11 }}>
                            ✕ Rifiuta
                          </button>
                        )}
                        <button onClick={() => deleteReview(r.id)} style={{ ...actionBtn, borderColor: "var(--glass-border)", color: "var(--text-muted)", padding: "6px 10px", fontSize: 11 }}>
                          Elimina
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── BOOKINGS TAB ── */}
        {activeTab === "bookings" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20 }}>
          {/* Main: Week view */}
          <div>
            {/* Week nav */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <h2 style={{ fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif", fontSize: 22, letterSpacing: 1.5, textTransform: "capitalize" }}>
                {monthLabel(weekDates)}
              </h2>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                {(["all", "pending", "confirmed", "completed", "cancelled"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    style={{
                      padding: "5px 12px",
                      fontSize: 11,
                      borderRadius: 100,
                      border: `1px solid ${filter === f ? "var(--red)" : "var(--glass-border)"}`,
                      background: filter === f ? "var(--red)" : "transparent",
                      color: filter === f ? "white" : "var(--text-secondary)",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      textTransform: "capitalize",
                    }}
                  >
                    {f === "all" ? "Tutti" : STATUS[f].label}
                  </button>
                ))}
                <div style={{ width: 1, height: 20, background: "var(--glass-border)", margin: "0 4px" }} />
                <button onClick={() => setWeekOffset(0)} style={{ ...navBtn, background: weekOffset === 0 ? "var(--red)" : "var(--glass-bg)", color: weekOffset === 0 ? "white" : "var(--text-secondary)", fontSize: 11, padding: "5px 12px", borderRadius: 6, width: "auto" }}>
                  Oggi
                </button>
                <button onClick={() => setWeekOffset((w) => w - 1)} style={navBtn}>‹</button>
                <button onClick={() => setWeekOffset((w) => w + 1)} style={navBtn}>›</button>
              </div>
            </div>

            {loading ? (
              <div style={{ padding: 60, textAlign: "center", color: "var(--text-muted)" }}>Caricamento...</div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10 }}>
                {weekDates.map((date) => {
                  const dayBookings = filtered
                    .filter((b) => b.date === date)
                    .sort((a, b) => a.time.localeCompare(b.time));
                  const today = date === todayStr;

                  return (
                    <div key={date} style={{
                      background: today ? "rgba(232,16,46,0.04)" : "var(--glass-bg)",
                      border: `1px solid ${today ? "rgba(232,16,46,0.25)" : "var(--glass-border)"}`,
                      borderRadius: 14,
                      padding: 14,
                      minHeight: 320,
                    }}>
                      <div style={{ marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid var(--glass-border)" }}>
                        <div style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: 1.5, color: today ? "var(--red)" : "var(--text-muted)", fontWeight: 600 }}>
                          {dayLabel(date)}
                        </div>
                        <div style={{ fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif", fontSize: 26, color: today ? "var(--red)" : "var(--text-primary)", lineHeight: 1.1 }}>
                          {date.split("-")[2]}
                        </div>
                        {dayBookings.length > 0 && (
                          <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 2 }}>
                            {dayBookings.length} prenotaz.
                          </div>
                        )}
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {dayBookings.map((b) => {
                          const sColor = SERVICES_COLORS[b.service] || "var(--red)";
                          const st = STATUS[b.status];
                          return (
                            <div key={b.id} style={{
                              padding: "10px 10px",
                              background: "rgba(255,255,255,0.02)",
                              border: "1px solid var(--glass-border)",
                              borderRadius: 10,
                              borderLeft: `3px solid ${sColor}`,
                              fontSize: 11,
                            }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                                <span style={{ fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif", fontSize: 16, color: "var(--text-primary)" }}>
                                  {b.time}
                                </span>
                                <span style={{ fontSize: 9, padding: "2px 7px", borderRadius: 100, background: st.bg, color: st.color, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>
                                  {st.label}
                                </span>
                              </div>
                              <div style={{ fontWeight: 600, color: "var(--text-primary)", marginBottom: 2 }}>{b.client}</div>
                              <div style={{ color: "var(--text-secondary)", marginBottom: 2 }}>{b.service}</div>
                              <div style={{ color: "var(--text-muted)" }}>{b.phone}</div>

                              <div style={{ display: "flex", gap: 4, marginTop: 8, flexWrap: "wrap" }}>
                                {b.status === "pending" && (
                                  <button onClick={() => updateStatus(b.id, "confirmed")} style={{ ...actionBtn, borderColor: "rgba(34,197,94,0.3)", color: "#22c55e" }}>
                                    Conferma
                                  </button>
                                )}
                                {b.status === "confirmed" && (
                                  <button onClick={() => updateStatus(b.id, "completed")} style={{ ...actionBtn, borderColor: "rgba(34,197,94,0.3)", color: "#22c55e" }}>
                                    Completa
                                  </button>
                                )}
                                {(b.status === "pending" || b.status === "confirmed") && (
                                  <button onClick={() => updateStatus(b.id, "cancelled")} style={{ ...actionBtn, borderColor: "rgba(239,68,68,0.3)", color: "#ef4444" }}>
                                    Annulla
                                  </button>
                                )}
                                <button onClick={() => deleteBooking(b.id)} style={{ ...actionBtn, borderColor: "var(--glass-border)", color: "var(--text-muted)" }}>
                                  Elimina
                                </button>
                              </div>
                            </div>
                          );
                        })}
                        {dayBookings.length === 0 && (
                          <div style={{ fontSize: 11, color: "var(--text-muted)", fontStyle: "italic", textAlign: "center", padding: "20px 0" }}>
                            Libero
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={sideCard}>
              <h3 style={sideTitle}>Nuove richieste</h3>
              {recentPending.length === 0 ? (
                <p style={{ fontSize: 13, color: "var(--text-muted)", fontStyle: "italic" }}>Nessuna richiesta in attesa</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {recentPending.map((b) => (
                    <div key={b.id} style={{
                      padding: "12px",
                      background: "rgba(245,158,11,0.04)",
                      border: "1px solid rgba(245,158,11,0.15)",
                      borderRadius: 10,
                    }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <strong style={{ fontSize: 13 }}>{b.client}</strong>
                        <span style={{ fontSize: 10, color: "var(--text-muted)" }}>{timeAgo(b.createdAt)}</span>
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{b.service}</div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                        {new Date(b.date + "T00:00:00").toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" })} · {b.time}
                      </div>
                      <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                        <button onClick={() => updateStatus(b.id, "confirmed")} style={{ ...actionBtn, borderColor: "rgba(34,197,94,0.3)", color: "#22c55e", flex: 1 }}>
                          Conferma
                        </button>
                        <button onClick={() => updateStatus(b.id, "cancelled")} style={{ ...actionBtn, borderColor: "rgba(239,68,68,0.3)", color: "#ef4444" }}>
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={sideCard}>
              <h3 style={sideTitle}>Per servizio</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {Object.entries(SERVICES_COLORS).map(([svc, color]) => {
                  const count = bookings.filter((b) => b.service === svc).length;
                  return (
                    <div key={svc} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: color, flexShrink: 0 }} />
                      <span style={{ flex: 1, fontSize: 12, color: "var(--text-secondary)" }}>{svc}</span>
                      <span style={{ fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif", fontSize: 18, color: "var(--text-primary)" }}>{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={sideCard}>
              <h3 style={sideTitle}>Azioni rapide</h3>
              <a href={`tel:${process.env.NEXT_PUBLIC_PHONE || "+393477938753"}`} style={quickAction}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "middle", marginRight: 8 }}><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" /></svg>
                Chiama cliente
              </a>
              <a href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP || "393477938753"}`} target="_blank" rel="noreferrer" style={quickAction}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "middle", marginRight: 8 }}><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
                Apri WhatsApp
              </a>
              <a href="/" style={quickAction}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "middle", marginRight: 8 }}><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" /></svg>
                Vai al sito
              </a>
            </div>
          </div>
        </div>
        )}

      </main>
    </div>
  );
}

// ── STYLES ──

const loginWrap: React.CSSProperties = {
  minHeight: "100vh",
  background: "var(--dark-1)",
  display: "grid",
  placeItems: "center",
  padding: 24,
};
const loginCard: React.CSSProperties = {
  width: 340,
  padding: 40,
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: 20,
  backdropFilter: "blur(30px)",
};
const pinInput: React.CSSProperties = {
  width: "100%",
  padding: "14px 16px",
  fontSize: 24,
  textAlign: "center",
  background: "rgba(255,255,255,0.04)",
  border: "1px solid var(--glass-border)",
  borderRadius: 12,
  color: "var(--text-primary)",
  outline: "none",
  fontFamily: "var(--font-outfit), sans-serif",
  marginBottom: 16,
  boxSizing: "border-box",
};
const loginBtn: React.CSSProperties = {
  width: "100%",
  padding: "14px",
  background: "var(--red)",
  color: "white",
  border: "none",
  borderRadius: 12,
  fontSize: 15,
  fontWeight: 600,
  cursor: "pointer",
  boxShadow: "0 4px 24px rgba(232,16,46,0.3)",
};
const topBar: React.CSSProperties = {
  padding: "16px 32px",
  borderBottom: "1px solid var(--glass-border)",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  background: "rgba(10,10,12,0.8)",
  backdropFilter: "blur(24px)",
  position: "sticky",
  top: 0,
  zIndex: 10,
};
const topLink: React.CSSProperties = {
  padding: "6px 16px",
  fontSize: 12,
  color: "var(--text-secondary)",
  border: "1px solid var(--glass-border)",
  borderRadius: 8,
  textDecoration: "none",
  background: "transparent",
  cursor: "pointer",
};
const statCard: React.CSSProperties = {
  padding: "20px",
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: 14,
  backdropFilter: "blur(20px)",
};
const navBtn: React.CSSProperties = {
  width: 30,
  height: 30,
  display: "grid",
  placeItems: "center",
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: 6,
  color: "var(--text-secondary)",
  fontSize: 16,
  cursor: "pointer",
};
const actionBtn: React.CSSProperties = {
  padding: "3px 8px",
  fontSize: 10,
  fontWeight: 600,
  background: "transparent",
  border: "1px solid var(--glass-border)",
  borderRadius: 6,
  cursor: "pointer",
  transition: "all 0.2s",
};
const sideCard: React.CSSProperties = {
  padding: 20,
  background: "var(--glass-bg)",
  border: "1px solid var(--glass-border)",
  borderRadius: 14,
  backdropFilter: "blur(20px)",
};
const sideTitle: React.CSSProperties = {
  fontFamily: "var(--font-bebas), 'Bebas Neue', sans-serif",
  fontSize: 18,
  letterSpacing: 1.5,
  marginBottom: 14,
};
const quickAction: React.CSSProperties = {
  display: "block",
  padding: "10px 14px",
  fontSize: 13,
  color: "var(--text-secondary)",
  textDecoration: "none",
  borderRadius: 8,
  transition: "all 0.2s",
  marginBottom: 4,
  border: "1px solid transparent",
};
