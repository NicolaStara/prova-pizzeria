"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SITE_CONFIG } from "@/lib/config";

const WA_NUMBER = SITE_CONFIG.whatsapp;

interface Message {
  id: number;
  from: "bot" | "user";
  text: string;
}

interface ReservationData {
  persons?: string;
  day?: string;
  time?: string;
  name?: string;
  phone?: string;
  notes?: string;
}

let _id = 0;
const uid = () => ++_id;

function parseMarkdown(text: string) {
  const html = text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br/>");
  return { __html: html };
}

function buildWhatsAppMessage(data: ReservationData) {
  return encodeURIComponent(
    `🍕 Prenotazione Forno Nero\n👥 Persone: ${data.persons}\n📅 Giorno: ${data.day}\n🕐 Ora: ${data.time}\n👤 Nome: ${data.name}\n📞 Telefono: ${data.phone}${data.notes ? `\n📝 Note: ${data.notes}` : ""}`
  );
}

function TypingDots() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "12px 16px" }}>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(245,158,11,0.5)", display: "inline-block" }}
          animate={{ y: [0, -5, 0] }}
          transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.15, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}

function Bubble({ msg }: { msg: Message }) {
  const isBot = msg.from === "bot";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      style={{
        display: "flex",
        justifyContent: isBot ? "flex-start" : "flex-end",
        marginBottom: 8,
      }}
    >
      <div
        dangerouslySetInnerHTML={parseMarkdown(msg.text)}
        style={{
          maxWidth: "82%",
          padding: "10px 14px",
          borderRadius: isBot ? "4px 16px 16px 16px" : "16px 4px 16px 16px",
          background: isBot
            ? "rgba(245,158,11,0.10)"
            : "rgba(245,158,11,0.85)",
          border: isBot ? "1px solid rgba(245,158,11,0.2)" : "none",
          color: isBot ? "rgba(240,240,242,0.9)" : "#0a0a0c",
          fontSize: 13,
          lineHeight: 1.55,
          fontWeight: isBot ? 300 : 500,
        }}
      />
    </motion.div>
  );
}

type Step = "persons" | "day" | "time" | "name" | "phone" | "notes" | "confirm" | "done";

const TIME_SLOTS = ["12:00", "12:30", "13:00", "13:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30", "22:00"];

export default function BookingBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typing, setTyping] = useState(false);
  const [step, setStep] = useState<Step>("persons");
  const [input, setInput] = useState("");
  const [data, setData] = useState<ReservationData>({});
  const [chips, setChips] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const addBot = useCallback((text: string) => {
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMessages((m) => [...m, { id: uid(), from: "bot", text }]);
    }, 700 + Math.random() * 400);
  }, []);

  const addUser = useCallback((text: string) => {
    setMessages((m) => [...m, { id: uid(), from: "user", text }]);
  }, []);

  // Init on open
  useEffect(() => {
    if (!open) return;
    if (messages.length > 0) return;
    addBot("🍕 Benvenuto al **Forno Nero**!\n\nSono qui per aiutarti a prenotare un tavolo. Per quante persone?");
    setChips(["1 persona", "2 persone", "3 persone", "4 persone", "5+", "Gruppo"]);
  }, [open, messages.length, addBot]);

  // Scroll to bottom
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  // Listen for external open event
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("open-booking-bot", handler);
    return () => window.removeEventListener("open-booking-bot", handler);
  }, []);

  const handleInput = useCallback((text: string) => {
    if (!text.trim()) return;
    addUser(text);
    setInput("");
    setChips([]);

    setTimeout(() => {
      if (step === "persons") {
        setData((d) => ({ ...d, persons: text }));
        setStep("day");
        addBot(`Perfetto, un tavolo per **${text}**! 📅\n\nPer quale giorno vorreste venire?`);
        const today = new Date();
        const days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(today);
          d.setDate(today.getDate() + i + 1);
          if (d.getDay() === 2) return null; // chiusi martedì
          return d.toLocaleDateString("it-IT", { weekday: "short", day: "numeric", month: "short" });
        }).filter(Boolean) as string[];
        setChips(days.slice(0, 5));
      } else if (step === "day") {
        setData((d) => ({ ...d, day: text }));
        setStep("time");
        addBot(`**${text}** annotato! 🕐\n\nA che ora preferite?`);
        setChips(TIME_SLOTS);
      } else if (step === "time") {
        setData((d) => ({ ...d, time: text }));
        setStep("name");
        addBot("Ottima scelta! A che nome prenoto il tavolo?");
      } else if (step === "name") {
        setData((d) => ({ ...d, name: text }));
        setStep("phone");
        addBot(`Benvenuto **${text}**! 📱\n\nLasciami un numero di telefono per conferma.`);
      } else if (step === "phone") {
        setData((d) => ({ ...d, phone: text }));
        setStep("notes");
        addBot("Ci sono richieste speciali? Allergie, seduta esterna, occasioni speciali? (oppure scrivi *nessuna*)");
      } else if (step === "notes") {
        const notes = text.toLowerCase() === "nessuna" || text === "/" ? undefined : text;
        setData((d) => ({ ...d, notes }));
        setStep("confirm");
        const newData = { ...data, notes };
        addBot(
          `📋 **Riepilogo prenotazione:**\n\n👥 ${newData.persons}\n📅 ${newData.day}\n🕐 ${newData.time}\n👤 ${newData.name}\n📞 ${newData.phone}${newData.notes ? `\n📝 ${newData.notes}` : ""}\n\nConfermi?`
        );
        setChips(["✅ Conferma", "✏️ Modifica"]);
      } else if (step === "confirm") {
        if (text.includes("Conferma")) {
          setStep("done");
          const msg = buildWhatsAppMessage(data);
          addBot("Perfetto! Reindirizzo su WhatsApp per confermare la prenotazione. **A presto al Forno Nero!** 🍕🔥");
          setTimeout(() => {
            window.open(`https://wa.me/${WA_NUMBER}?text=${msg}`, "_blank");
          }, 1200);
        } else {
          setStep("persons");
          setData({});
          setMessages([]);
          setTimeout(() => {
            addBot("Nessun problema! Ricominciamo da capo. Per quante persone vorresti prenotare?");
            setChips(["1 persona", "2 persone", "3 persone", "4 persone", "5+", "Gruppo"]);
          }, 100);
        }
      }
    }, 100);
  }, [step, data, addBot, addUser]);

  return (
    <>
      {/* Floating Button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            onClick={() => setOpen(true)}
            style={{
              position: "fixed",
              bottom: 28,
              right: 28,
              width: 60,
              height: 60,
              borderRadius: "50%",
              background: "var(--amber)",
              border: "none",
              cursor: "pointer",
              display: "grid",
              placeItems: "center",
              boxShadow: "0 4px 24px rgba(245,158,11,0.5)",
              zIndex: 200,
            }}
            aria-label="Prenota un tavolo"
          >
            <svg width="28" height="28" viewBox="0 0 64 64" fill="none">
              <circle cx="32" cy="32" r="22" fill="rgba(255,255,255,0.15)" />
              <circle cx="32" cy="32" r="22" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
              <line x1="32" y1="10" x2="32" y2="54" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
              <line x1="10" y1="32" x2="54" y2="32" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
              <circle cx="32" cy="22" r="5" fill="white" opacity="0.85" />
              <circle cx="22" cy="38" r="4" fill="white" opacity="0.85" />
              <circle cx="42" cy="38" r="4" fill="white" opacity="0.85" />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            style={{
              position: "fixed",
              bottom: 28,
              right: 28,
              width: 360,
              maxWidth: "calc(100vw - 40px)",
              height: 520,
              borderRadius: 20,
              background: "rgba(10,10,12,0.95)",
              border: "1px solid rgba(245,158,11,0.2)",
              boxShadow: "0 24px 80px rgba(0,0,0,0.6), 0 0 40px rgba(245,158,11,0.08)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              zIndex: 200,
              backdropFilter: "blur(20px)",
            }}
          >
            {/* Header */}
            <div style={{
              padding: "16px 20px",
              borderBottom: "1px solid rgba(245,158,11,0.15)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              background: "rgba(245,158,11,0.06)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: "50%",
                  background: "rgba(245,158,11,0.15)",
                  border: "1px solid rgba(245,158,11,0.3)",
                  display: "grid", placeItems: "center",
                  fontSize: 18,
                }}>🍕</div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>Forno Nero</div>
                  <div style={{ fontSize: 11, color: "var(--amber)", letterSpacing: 0.5 }}>● Online — Prenota un tavolo</div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer", padding: 4, lineHeight: 1 }}
                aria-label="Chiudi"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: "16px 14px", scrollbarWidth: "none" }}>
              {messages.map((m) => <Bubble key={m.id} msg={m} />)}
              {typing && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{
                  background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.15)",
                  borderRadius: "4px 16px 16px 16px", display: "inline-block", marginBottom: 8,
                }}>
                  <TypingDots />
                </motion.div>
              )}
            </div>

            {/* Quick chips */}
            {chips.length > 0 && (
              <div style={{ padding: "0 14px 10px", display: "flex", flexWrap: "wrap", gap: 6 }}>
                {chips.map((c) => (
                  <button
                    key={c}
                    onClick={() => handleInput(c)}
                    style={{
                      padding: "6px 12px",
                      background: "rgba(245,158,11,0.08)",
                      border: "1px solid rgba(245,158,11,0.25)",
                      borderRadius: 100,
                      color: "rgba(245,158,11,0.9)",
                      fontSize: 12,
                      cursor: "pointer",
                      transition: "all 0.2s",
                      fontFamily: "var(--font-outfit)",
                    }}
                    onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.background = "rgba(245,158,11,0.18)"; }}
                    onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.background = "rgba(245,158,11,0.08)"; }}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            {step !== "done" && (
              <form
                onSubmit={(e) => { e.preventDefault(); handleInput(input); }}
                style={{
                  padding: "12px 14px",
                  borderTop: "1px solid rgba(245,158,11,0.1)",
                  display: "flex",
                  gap: 8,
                }}
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Scrivi un messaggio..."
                  style={{
                    flex: 1,
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(245,158,11,0.15)",
                    borderRadius: 10,
                    padding: "10px 14px",
                    color: "var(--text-primary)",
                    fontSize: 13,
                    outline: "none",
                    fontFamily: "var(--font-outfit)",
                  }}
                  onFocus={(e) => { e.target.style.borderColor = "rgba(245,158,11,0.5)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "rgba(245,158,11,0.15)"; }}
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  style={{
                    width: 40, height: 40,
                    borderRadius: "50%",
                    background: input.trim() ? "var(--amber)" : "rgba(245,158,11,0.15)",
                    border: "none",
                    cursor: input.trim() ? "pointer" : "default",
                    display: "grid", placeItems: "center",
                    transition: "all 0.2s",
                    flexShrink: 0,
                  }}
                  aria-label="Invia"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={input.trim() ? "#0a0a0c" : "rgba(245,158,11,0.4)"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                </button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
