"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SITE_CONFIG } from "@/lib/config";

const WA_NUMBER = SITE_CONFIG.whatsapp;

// ── Types ──────────────────────────────────────────────────────────────────────

interface Message {
  id: number;
  from: "bot" | "user";
  text: string;
}

interface BookingData {
  service?: string;
  day?: string;
  name?: string;
  phone?: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

let _id = 0;
const uid = () => ++_id;

function parseMarkdown(text: string) {
  const html = text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br/>");
  return { __html: html };
}

function buildWhatsAppMessage(data: BookingData) {
  return encodeURIComponent(
    `Prenotazione Meccatronica di Beniamino Maccioni\nServizio: ${data.service}\nGiorno: ${data.day}\nNome: ${data.name}\nTelefono: ${data.phone}`
  );
}

// ── Typing indicator ───────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "12px 16px" }}>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.3)",
            display: "inline-block",
          }}
          animate={{ y: [0, -5, 0] }}
          transition={{
            repeat: Infinity,
            duration: 0.7,
            delay: i * 0.15,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

// ── Message bubble ─────────────────────────────────────────────────────────────

function Bubble({ msg }: { msg: Message }) {
  const isBot = msg.from === "bot";
  return (
    <motion.div
      style={{
        display: "flex",
        justifyContent: isBot ? "flex-start" : "flex-end",
        marginBottom: 8,
      }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      <div
        style={{
          maxWidth: "80%",
          padding: "10px 16px",
          fontSize: 14,
          lineHeight: 1.6,
          background: isBot ? "rgba(255,255,255,0.06)" : "var(--red)",
          color: isBot ? "var(--text-primary)" : "white",
          borderRadius: isBot ? "16px 16px 16px 4px" : "16px 16px 4px 16px",
        }}
        dangerouslySetInnerHTML={parseMarkdown(msg.text)}
      />
    </motion.div>
  );
}

// ── Quick reply pills ──────────────────────────────────────────────────────────

function QuickReplies({
  options,
  onSelect,
}: {
  options: string[];
  onSelect: (opt: string) => void;
}) {
  return (
    <motion.div
      style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "0 16px 12px" }}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.25 }}
    >
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onSelect(opt)}
          style={{
            padding: "8px 12px",
            fontSize: 12,
            borderRadius: 100,
            border: "1px solid rgba(232, 16, 46, 0.4)",
            background: "transparent",
            color: "#ff4d6a",
            cursor: "pointer",
            transition: "background 0.2s",
            minHeight: 36,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(232, 16, 46, 0.1)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          {opt}
        </button>
      ))}
    </motion.div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function BookingBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [step, setStep] = useState(0);
  const [booking, setBooking] = useState<BookingData>({});
  const [typing, setTyping] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [inputMode, setInputMode] = useState<null | "text" | "tel" | "date">(null);
  const [currentOptions, setCurrentOptions] = useState<string[]>([]);
  const [unread, setUnread] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [dateSelect, setDateSelect] = useState({ d: "01", m: "01", y: String(new Date().getFullYear()) });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }, []);

  const addUserMessage = useCallback((text: string) => {
    setMessages((prev) => [...prev, { id: uid(), from: "user", text }]);
  }, []);

  const addBotMessage = useCallback(
    (text: string, delay = 800) => {
      setTyping(true);
      setCurrentOptions([]);
      return new Promise<void>((resolve) => {
        setTimeout(() => {
          setTyping(false);
          setMessages((prev) => [...prev, { id: uid(), from: "bot", text }]);
          scrollToBottom();
          resolve();
        }, delay);
      });
    },
    [scrollToBottom]
  );

  const showOptions = useCallback((options: string[]) => {
    setCurrentOptions(options);
    setInputMode(null);
  }, []);

  const showInput = useCallback(
    (mode: "text" | "tel" | "date") => {
      setInputMode(mode);
      setCurrentOptions([]);
      if (mode !== "date") setTimeout(() => inputRef.current?.focus(), 100);
    },
    []
  );

  const resetBot = useCallback(() => {
    setMessages([]);
    setStep(0);
    setBooking({});
    setTyping(false);
    setInputValue("");
    setInputMode(null);
    setCurrentOptions([]);
    setInitialized(true);
    setTimeout(() => goToStep(0), 50);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Step machine ─────────────────────────────────────────────────────────────

  const goToStep = useCallback(
    async (nextStep: number, data?: Partial<BookingData>) => {
      const merged = { ...booking, ...data };
      if (data) setBooking(merged);
      setInputMode(null);
      setCurrentOptions([]);
      setStep(nextStep);

      switch (nextStep) {
        case 0:
          await addBotMessage(
            "Ciao! 👋 Sono l'assistente di **Meccatronica di Beniamino Maccioni**. Come posso aiutarti?"
          );
          showOptions(["📅 Prenota intervento", "ℹ️ Orari & Info", "📞 Contattaci"]);
          break;

        case 1:
          await addBotMessage("Ottimo! 🔧 Quale servizio ti serve?");
          showOptions([
            "Tagliando Completo",
            "Preparazione Sportiva",
            "Impianto Elettrico",
            "Pneumatici & Assetto",
            "Freni & Sospensioni",
            "Revisione & Collaudo",
          ]);
          break;

        case 2:
          await addBotMessage("Perfetto! 📅 Che data preferisci?");
          showInput("date");
          break;

        case 3:
          await addBotMessage("Come ti chiami? 👤");
          showInput("text");
          break;

        case 4:
          await addBotMessage("Il tuo numero di telefono? 📱");
          showInput("tel");
          break;

        case 5: {
          const summary =
            `✅ **Riepilogo prenotazione:**\n` +
            `🔧 Servizio: ${merged.service}\n` +
            `📅 Giorno: ${merged.day}\n` +
            `👤 Nome: ${merged.name}\n` +
            `📱 Tel: ${merged.phone}\n\n` +
            `Confermi?`;
          await addBotMessage(summary);
          showOptions(["✅ Conferma", "✏️ Ricomincia"]);
          break;
        }

        case 6: {
          try {
            const [dd, mm, yyyy] = (merged.day ?? "").split("/");
            const isoDate = `${yyyy}-${mm}-${dd}`;
            await fetch("/api/bookings", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                date: isoDate,
                time: "09:00",
                service: merged.service,
                client: merged.name,
                phone: merged.phone,
              }),
            });
          } catch {
            // Non blocchiamo il flusso se il backend non risponde
          }
          const waMsg = buildWhatsAppMessage(merged);
          window.open(`https://wa.me/${WA_NUMBER}?text=${waMsg}`, "_blank");
          await addBotMessage(
            "🏎️ **Prenotazione salvata!** Ti abbiamo anche reindirizzato su WhatsApp per confermare. A presto!"
          );
          break;
        }

        case 10:
          await addBotMessage(
            `📍 Siamo in **${SITE_CONFIG.address}**\n` +
              `⏰ Lun-Ven: **8:00 - 18:30**\n` +
              `⏰ Sab: **8:00 - 13:00**\n` +
              `📞 **${SITE_CONFIG.phone}**`
          );
          showOptions(["📅 Prenota ora", "👋 Grazie"]);
          break;

        case 11:
          window.open(`https://wa.me/${WA_NUMBER}`, "_blank");
          await addBotMessage(
            "Puoi contattarci su WhatsApp per qualsiasi domanda! 💬"
          );
          showOptions(["📅 Prenota ora", "👋 Grazie"]);
          break;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [addBotMessage, booking, showInput, showOptions]
  );

  // ── Option handler ────────────────────────────────────────────────────────────

  const handleOption = useCallback(
    (opt: string) => {
      addUserMessage(opt);
      setCurrentOptions([]);

      if (step === 0) {
        if (opt.includes("Prenota")) goToStep(1);
        else if (opt.includes("Orari")) goToStep(10);
        else if (opt.includes("Contattaci")) goToStep(11);
      } else if (step === 1) {
        goToStep(2, { service: opt });
      } else if (step === 5) {
        if (opt.includes("Conferma")) goToStep(6);
        else {
          setBooking({});
          goToStep(0);
        }
      } else if (step === 10 || step === 11) {
        if (opt.includes("Prenota")) goToStep(1);
        else goToStep(0);
      }
    },
    [addUserMessage, goToStep, step]
  );

  // ── Date confirm ──────────────────────────────────────────────────────────────

  const handleDateConfirm = useCallback(() => {
    const { d, m, y } = dateSelect;
    const formatted = `${d}/${m}/${y}`;
    addUserMessage(formatted);
    setInputMode(null);
    goToStep(3, { day: formatted });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateSelect, addUserMessage]);

  // ── Input submit ──────────────────────────────────────────────────────────────

  const handleInputSubmit = useCallback(() => {
    const val = inputValue.trim();
    if (!val) return;
    addUserMessage(val);
    setInputValue("");
    setInputMode(null);

    if (step === 2) {
      const [y, m, d] = val.split("-");
      const formatted = `${d}/${m}/${y}`;
      goToStep(3, { day: formatted });
    } else if (step === 3) goToStep(4, { name: val });
    else if (step === 4) goToStep(5, { phone: val });
  }, [addUserMessage, goToStep, inputValue, step]);

  // ── Initialize on open ────────────────────────────────────────────────────────

  useEffect(() => {
    if (open && !initialized) {
      setInitialized(true);
      goToStep(0);
    }
  }, [open, initialized, goToStep]);

  // ── Listen for external open-booking-bot events ───────────────────────────────

  useEffect(() => {
    const handler = (e: Event) => {
      const service = (e as CustomEvent<{ service: string }>).detail?.service;
      setOpen(true);
      if (!initialized) {
        setInitialized(true);
        goToStep(0).then(() => {
          if (service) {
            setTimeout(() => {
              addUserMessage("📅 Prenota intervento");
              goToStep(1).then(() => {
                setTimeout(() => {
                  addUserMessage(service);
                  goToStep(2, { service });
                }, 300);
              });
            }, 300);
          }
        });
      }
    };
    window.addEventListener("open-booking-bot", handler);
    return () => window.removeEventListener("open-booking-bot", handler);
  }, [initialized, goToStep, addUserMessage]);

  useEffect(() => {
    if (!open && initialized) setUnread(true);
  }, [open, initialized]);

  useEffect(() => {
    if (open) setUnread(false);
  }, [open]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, typing, scrollToBottom]);

  // ── Shared input styles ───────────────────────────────────────────────────────

  const inputStyle: React.CSSProperties = {
    flex: 1,
    background: "rgba(255,255,255,0.06)",
    border: "1px solid var(--glass-border)",
    borderRadius: 12,
    padding: "8px 12px",
    fontSize: 14,
    color: "var(--text-primary)",
    outline: "none",
  };

  const sendBtnStyle: React.CSSProperties = {
    background: "var(--red)",
    color: "white",
    border: "none",
    borderRadius: 12,
    padding: "8px 14px",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
  };

  const selectStyle: React.CSSProperties = {
    flex: 1,
    background: "rgba(255,255,255,0.06)",
    border: "1px solid var(--glass-border)",
    borderRadius: 12,
    padding: "8px 6px",
    fontSize: 14,
    color: "var(--text-primary)",
    outline: "none",
    cursor: "pointer",
  };

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div className="bot-container" style={{ position: "fixed", right: 24, zIndex: 9994, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 }}>
      {/* Chat window */}
      <AnimatePresence>
        {open && (
          <motion.div
            style={{
              display: "flex",
              flexDirection: "column",
              borderRadius: 20,
              overflow: "hidden",
              border: "1px solid var(--glass-border)",
              background: "var(--dark-1)",
              width: "min(360px, calc(100vw - 24px))",
              maxHeight: "min(560px, calc(100dvh - 100px))",
              boxShadow: "0 25px 80px rgba(0,0,0,0.6), 0 0 40px rgba(232, 16, 46, 0.08)",
            }}
            initial={{ opacity: 0, y: 32, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 340, damping: 28 }}
          >
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 16px", background: "rgba(255,255,255,0.03)", borderBottom: "1px solid var(--glass-border)", flexShrink: 0 }}>
              <div style={{ position: "relative", flexShrink: 0 }}>
                <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--red)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" /></svg>
                </div>
                <span style={{ position: "absolute", bottom: 0, right: 0, width: 12, height: 12, borderRadius: "50%", background: "#22c55e", border: "2px solid var(--dark-1)" }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.2 }}>
                  Meccatronica di Beniamino
                </p>
                <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>Assistente Prenotazioni</p>
              </div>
              {initialized && (
                <button
                  onClick={resetBot}
                  title="Ricomincia"
                  style={{ width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", background: "transparent", border: "none", color: "var(--text-secondary)", fontSize: 18, cursor: "pointer" }}
                >
                  ↺
                </button>
              )}
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: "auto", padding: "12px 16px", display: "flex", flexDirection: "column" }}>
              {messages.map((m) => (
                <Bubble key={m.id} msg={m} />
              ))}

              <AnimatePresence>
                {typing && (
                  <motion.div
                    style={{ display: "flex", justifyContent: "flex-start", marginBottom: 8 }}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: "16px 16px 16px 4px" }}>
                      <TypingDots />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div ref={messagesEndRef} />
            </div>

            {/* Quick replies */}
            <AnimatePresence>
              {currentOptions.length > 0 && (
                <QuickReplies options={currentOptions} onSelect={handleOption} />
              )}
            </AnimatePresence>

            {/* Text / tel input */}
            <AnimatePresence>
              {inputMode && inputMode !== "date" && (
                <motion.div
                  style={{ padding: "8px 16px 16px", display: "flex", gap: 8 }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <input
                    ref={inputRef}
                    type={inputMode}
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleInputSubmit()}
                    placeholder={inputMode === "tel" ? "+39 000 000 0000" : "Scrivi qui…"}
                    style={inputStyle}
                  />
                  <button onClick={handleInputSubmit} style={sendBtnStyle}>
                    →
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Date select */}
            <AnimatePresence>
              {inputMode === "date" && (
                <motion.div
                  style={{ padding: "8px 16px 16px" }}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 8 }}>
                    Seleziona giorno / mese / anno:
                  </p>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <select
                      value={dateSelect.d}
                      onChange={(e) => setDateSelect((s) => ({ ...s, d: e.target.value }))}
                      style={selectStyle}
                    >
                      {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, "0")).map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                    <select
                      value={dateSelect.m}
                      onChange={(e) => setDateSelect((s) => ({ ...s, m: e.target.value }))}
                      style={{ ...selectStyle, flex: 2 }}
                    >
                      {["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"].map((name, i) => (
                        <option key={i} value={String(i + 1).padStart(2, "0")}>{name}</option>
                      ))}
                    </select>
                    <select
                      value={dateSelect.y}
                      onChange={(e) => setDateSelect((s) => ({ ...s, y: e.target.value }))}
                      style={{ ...selectStyle, flex: 1.5 }}
                    >
                      {[0, 1, 2].map((offset) => {
                        const y = String(new Date().getFullYear() + offset);
                        return <option key={y} value={y}>{y}</option>;
                      })}
                    </select>
                    <button onClick={handleDateConfirm} style={{ ...sendBtnStyle, flexShrink: 0 }}>
                      →
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB Toggle */}
      <div style={{ position: "relative" }}>
        {/* Pulse ring */}
        <motion.span
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            background: "var(--red)",
          }}
          animate={{ scale: [1, 1.5], opacity: [0.4, 0] }}
          transition={{ repeat: Infinity, duration: 1.6, ease: "easeOut" }}
        />

        {/* Unread badge */}
        <AnimatePresence>
          {unread && (
            <motion.span
              style={{
                position: "absolute",
                top: -4,
                right: -4,
                width: 16,
                height: 16,
                borderRadius: "50%",
                background: "#ef4444",
                zIndex: 10,
              }}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
            />
          )}
        </AnimatePresence>

        <button
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Chiudi chat" : "Apri chat"}
          style={{
            position: "relative",
            width: 64,
            height: 64,
            borderRadius: "50%",
            background: "var(--red)",
            color: "white",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            boxShadow: "0 4px 30px rgba(232, 16, 46, 0.4)",
            zIndex: 10,
          }}
        >
          <AnimatePresence mode="wait">
            <motion.span
              key={open ? "close" : "open"}
              initial={{ rotate: -30, opacity: 0, scale: 0.7 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 30, opacity: 0, scale: 0.7 }}
              transition={{ duration: 0.2 }}
              style={{ fontSize: 26, lineHeight: 1 }}
            >
              {open ? "✕" : (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
                  <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"/>
                </svg>
              )}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </div>
  );
}
