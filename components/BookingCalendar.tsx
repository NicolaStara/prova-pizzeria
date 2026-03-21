"use client";

import { useEffect, useState, useCallback } from "react";

interface Booking {
  id: string;
  date: string;
  time: string;
  service: string;
  client: string;
  phone: string;
  status: string;
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  const d = new Date(year, month, 1).getDay();
  return d === 0 ? 6 : d - 1; // monday = 0
}

const MONTH_NAMES = [
  "Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno",
  "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre",
];

const DAY_NAMES = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];

export default function BookingCalendar() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    try {
      const res = await fetch("/api/bookings");
      const data = await res.json();
      setBookings(Array.isArray(data) ? data : []);
    } catch {
      setBookings([]);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Listen for new bookings from the chatbot
  useEffect(() => {
    const handler = () => {
      setTimeout(fetchBookings, 1000);
    };
    window.addEventListener("booking-created", handler);
    return () => window.removeEventListener("booking-created", handler);
  }, [fetchBookings]);

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear((y) => y - 1); }
    else setMonth((m) => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear((y) => y + 1); }
    else setMonth((m) => m + 1);
  };
  const goToday = () => {
    setYear(now.getFullYear());
    setMonth(now.getMonth());
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const getDateStr = (day: number) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const bookingsForDate = (dateStr: string) =>
    bookings.filter((b) => b.date === dateStr);

  const selectedBookings = selectedDate ? bookingsForDate(selectedDate) : [];

  // Build calendar grid cells
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <section className="calendar-section" id="prenota">
      <div className="section-header reveal">
        <div className="section-label">Prenotazioni</div>
        <div className="section-title">
          SCEGLI IL TUO <span className="accent">GIORNO</span>
        </div>
      </div>

      <div className="calendar-wrapper reveal">
        <div className="calendar-container">
          {/* Month nav */}
          <div className="calendar-nav">
            <button className="calendar-nav-btn" onClick={prevMonth} aria-label="Mese precedente">‹</button>
            <div className="calendar-month-label">
              <span>{MONTH_NAMES[month]}</span>
              <span className="calendar-year">{year}</span>
            </div>
            <button className="calendar-nav-btn" onClick={nextMonth} aria-label="Mese successivo">›</button>
            <button className="calendar-today-btn" onClick={goToday}>Oggi</button>
          </div>

          {/* Day headers */}
          <div className="calendar-grid">
            {DAY_NAMES.map((d) => (
              <div key={d} className="calendar-day-header">{d}</div>
            ))}

            {/* Day cells */}
            {cells.map((day, i) => {
              if (day === null) return <div key={`e${i}`} className="calendar-cell calendar-cell-empty" />;

              const dateStr = getDateStr(day);
              const count = bookingsForDate(dateStr).length;
              const isToday = dateStr === todayStr;
              const isSelected = dateStr === selectedDate;
              const isPast = dateStr < todayStr;

              return (
                <button
                  key={dateStr}
                  className={[
                    "calendar-cell",
                    isToday && "calendar-cell-today",
                    isSelected && "calendar-cell-selected",
                    isPast && "calendar-cell-past",
                  ].filter(Boolean).join(" ")}
                  onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                >
                  <span className="calendar-cell-day">{day}</span>
                  {count > 0 && (
                    <span className="calendar-cell-dots">
                      {Array.from({ length: Math.min(count, 3) }).map((_, j) => (
                        <span key={j} className="calendar-dot" />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected day detail */}
        <div className="calendar-detail">
          {selectedDate ? (
            <>
              <div className="calendar-detail-header">
                <span className="calendar-detail-date">
                  {new Date(selectedDate + "T00:00:00").toLocaleDateString("it-IT", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </span>
                <span className="calendar-detail-count">
                  {selectedBookings.length} prenotazion{selectedBookings.length === 1 ? "e" : "i"}
                </span>
              </div>
              {selectedBookings.length === 0 ? (
                <div className="calendar-detail-empty">
                  Nessuna prenotazione per questo giorno.
                  <br />
                  <button
                    className="calendar-book-btn"
                    onClick={() =>
                      window.dispatchEvent(new CustomEvent("open-booking-bot", { detail: {} }))
                    }
                  >
                    Prenota ora →
                  </button>
                </div>
              ) : (
                <div className="calendar-detail-list">
                  {selectedBookings.map((b) => (
                    <div key={b.id} className="calendar-booking-item">
                      <div className="calendar-booking-time">{b.time}</div>
                      <div className="calendar-booking-info">
                        <strong>{b.client}</strong>
                        <span>{b.service}</span>
                        <span className="calendar-booking-phone">{b.phone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="calendar-detail-empty">
              Seleziona un giorno per vedere le prenotazioni.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
