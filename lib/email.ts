import { Resend } from "resend";
import type { BookingResponse } from "@/lib/models/booking";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL =
  process.env.FROM_EMAIL || "noreply@meccatronica-maccioni.it";
const ADMIN_EMAIL =
  process.env.ADMIN_EMAIL || "maccionibeniamino@gmail.com";

// ── Helpers ────────────────────────────────────────────────────────────────

function formatDate(isoDate: string): string {
  try {
    return new Date(isoDate + "T00:00:00").toLocaleDateString("it-IT", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return isoDate;
  }
}

const brandStyle = `
  font-family: 'Outfit', Arial, sans-serif;
  background-color: #0A0A0C;
  color: #F0F0F2;
  margin: 0;
  padding: 0;
`;

function emailWrapper(content: string): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Meccatronica di Maccioni Beniamino</title>
</head>
<body style="${brandStyle}">
  <div style="max-width:600px;margin:0 auto;padding:32px 24px;">
    <!-- Header -->
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:32px;padding-bottom:24px;border-bottom:1px solid rgba(255,255,255,0.08);">
      <div style="width:44px;height:44px;background:#E8102E;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;">
        <span style="color:white;font-size:22px;">🔧</span>
      </div>
      <div>
        <div style="font-family:Arial,sans-serif;font-size:20px;font-weight:700;letter-spacing:2px;color:#F0F0F2;text-transform:uppercase;">
          MECCATRONICA
        </div>
        <div style="font-size:11px;color:rgba(240,240,242,0.55);letter-spacing:1px;">
          di Maccioni Beniamino — Iglesias (SU)
        </div>
      </div>
    </div>

    ${content}

    <!-- Footer -->
    <div style="margin-top:40px;padding-top:24px;border-top:1px solid rgba(255,255,255,0.08);text-align:center;">
      <p style="font-size:12px;color:rgba(240,240,242,0.3);margin:0 0 6px;">
        Meccatronica di Maccioni Beniamino
      </p>
      <p style="font-size:12px;color:rgba(240,240,242,0.3);margin:0 0 6px;">
        Via Andromeda 14, 09016 Iglesias (SU) — Tel: +39 347 793 8753
      </p>
      <p style="font-size:11px;color:rgba(240,240,242,0.2);margin:8px 0 0;">
        Questa email è stata generata automaticamente. Non rispondere a questo messaggio.
      </p>
    </div>
  </div>
</body>
</html>`;
}

function bookingInfoBlock(booking: BookingResponse): string {
  return `
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:20px;margin:20px 0;">
      <table style="width:100%;border-collapse:collapse;">
        <tr>
          <td style="padding:8px 0;color:rgba(240,240,242,0.55);font-size:13px;width:140px;">📅 Data</td>
          <td style="padding:8px 0;color:#F0F0F2;font-size:13px;font-weight:600;">${formatDate(booking.date)}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:rgba(240,240,242,0.55);font-size:13px;">🕐 Orario</td>
          <td style="padding:8px 0;color:#F0F0F2;font-size:13px;font-weight:600;">${booking.time}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:rgba(240,240,242,0.55);font-size:13px;">🚗 Servizio</td>
          <td style="padding:8px 0;color:#E8102E;font-size:13px;font-weight:600;">${booking.service}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:rgba(240,240,242,0.55);font-size:13px;">👤 Cliente</td>
          <td style="padding:8px 0;color:#F0F0F2;font-size:13px;font-weight:600;">${booking.client}</td>
        </tr>
        <tr>
          <td style="padding:8px 0;color:rgba(240,240,242,0.55);font-size:13px;">📞 Telefono</td>
          <td style="padding:8px 0;color:#F0F0F2;font-size:13px;font-weight:600;">${booking.phone}</td>
        </tr>
        ${booking.email ? `<tr>
          <td style="padding:8px 0;color:rgba(240,240,242,0.55);font-size:13px;">📧 Email</td>
          <td style="padding:8px 0;color:#F0F0F2;font-size:13px;font-weight:600;">${booking.email}</td>
        </tr>` : ""}
        ${booking.notes ? `<tr>
          <td style="padding:8px 0;color:rgba(240,240,242,0.55);font-size:13px;">📝 Note</td>
          <td style="padding:8px 0;color:#F0F0F2;font-size:13px;">${booking.notes}</td>
        </tr>` : ""}
      </table>
    </div>`;
}

// ── Funzioni esportate ────────────────────────────────────────────────────

/**
 * Email di conferma prenotazione al cliente.
 * Viene inviata solo se il booking ha un campo email.
 */
export async function sendBookingConfirmation(
  booking: BookingResponse
): Promise<void> {
  if (!booking.email) return;
  if (!process.env.RESEND_API_KEY) {
    console.warn("[Email] RESEND_API_KEY mancante. Email non inviata.");
    return;
  }

  const content = `
    <h1 style="font-size:26px;font-weight:700;color:#F0F0F2;margin:0 0 8px;letter-spacing:1px;">
      Prenotazione confermata ✓
    </h1>
    <p style="color:rgba(240,240,242,0.55);font-size:14px;margin:0 0 24px;">
      Ciao ${booking.client}, la tua prenotazione è stata ricevuta con successo.
      Ti contatteremo per confermarla definitivamente.
    </p>

    ${bookingInfoBlock(booking)}

    <div style="background:rgba(232,16,46,0.08);border:1px solid rgba(232,16,46,0.2);border-radius:10px;padding:16px;margin-top:20px;">
      <p style="color:rgba(240,240,242,0.7);font-size:13px;margin:0;">
        <strong style="color:#E8102E;">Importante:</strong>
        Riceverai una conferma definitiva via telefono o WhatsApp.
        Per urgenze o modifiche, contattaci al <strong>+39 347 793 8753</strong>.
      </p>
    </div>

    <div style="text-align:center;margin-top:28px;">
      <a href="https://meccatronica-maccioni.it"
         style="display:inline-block;background:#E8102E;color:white;padding:12px 32px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.5px;">
        Visita il nostro sito
      </a>
    </div>`;

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: booking.email,
      subject: "Prenotazione confermata — Meccatronica Maccioni",
      html: emailWrapper(content),
    });
    console.log(`[Email] Conferma inviata a ${booking.email}`);
  } catch (err) {
    console.error("[Email] Errore invio conferma cliente:", err);
  }
}

/**
 * Email di notifica nuova prenotazione all'admin.
 */
export async function sendBookingNotification(
  booking: BookingResponse
): Promise<void> {
  if (!process.env.RESEND_API_KEY) {
    console.warn("[Email] RESEND_API_KEY mancante. Notifica admin non inviata.");
    return;
  }

  const content = `
    <h1 style="font-size:24px;font-weight:700;color:#F0F0F2;margin:0 0 8px;letter-spacing:1px;">
      🔔 Nuova prenotazione ricevuta
    </h1>
    <p style="color:rgba(240,240,242,0.55);font-size:14px;margin:0 0 24px;">
      Una nuova prenotazione è stata registrata sul sito. Dettagli qui sotto.
    </p>

    ${bookingInfoBlock(booking)}

    <div style="text-align:center;margin-top:28px;">
      <a href="https://meccatronica-maccioni.it/admin"
         style="display:inline-block;background:#E8102E;color:white;padding:12px 32px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.5px;">
        Apri Dashboard Admin
      </a>
    </div>`;

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: ADMIN_EMAIL,
      subject: `Nuova prenotazione: ${booking.client} — ${booking.service}`,
      html: emailWrapper(content),
    });
    console.log(`[Email] Notifica admin inviata per prenotazione ${booking.id}`);
  } catch (err) {
    console.error("[Email] Errore invio notifica admin:", err);
  }
}

/**
 * Email di richiesta recensione al cliente dopo lavoro completato.
 */
export async function sendReviewRequestEmail(
  booking: BookingResponse,
  reviewToken: string
): Promise<void> {
  if (!booking.email) return;
  if (!process.env.RESEND_API_KEY) {
    console.warn("[Email] RESEND_API_KEY mancante. Email recensione non inviata.");
    return;
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://meccatronica-maccioni.it";
  const reviewUrl = `${siteUrl}/recensione/${reviewToken}`;

  const content = `
    <h1 style="font-size:26px;font-weight:700;color:#F0F0F2;margin:0 0 8px;letter-spacing:1px;">
      Il lavoro è completato! ✓
    </h1>
    <p style="color:rgba(240,240,242,0.55);font-size:14px;margin:0 0 24px;line-height:1.7;">
      Ciao <strong style="color:#F0F0F2;">${booking.client}</strong>,<br/>
      il tuo veicolo è pronto. Speriamo che il servizio ti abbia soddisfatto!<br/>
      Ci farebbe molto piacere leggere la tua opinione.
    </p>

    ${bookingInfoBlock(booking)}

    <div style="text-align:center;margin:32px 0;">
      <a href="${reviewUrl}"
         style="display:inline-block;background:#E8102E;color:white;padding:14px 36px;border-radius:10px;text-decoration:none;font-size:15px;font-weight:700;letter-spacing:0.5px;box-shadow:0 4px 20px rgba(232,16,46,0.3);">
        ★ Lascia la tua Recensione
      </a>
    </div>

    <p style="color:rgba(240,240,242,0.35);font-size:12px;text-align:center;">
      Il link è valido per 30 giorni. La recensione sarà visibile dopo approvazione.
    </p>`;

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: booking.email,
      subject: "Grazie per aver scelto Meccatronica — Lascia la tua recensione",
      html: emailWrapper(content),
    });
    console.log(`[Email] Richiesta recensione inviata a ${booking.email}`);
  } catch (err) {
    console.error("[Email] Errore invio email recensione:", err);
  }
}

/**
 * Email di promemoria revisione.
 * Da chiamare tramite cron job per i clienti con revisione completata ~11 mesi fa.
 */
export async function sendRevisioneReminder(booking: BookingResponse): Promise<void> {
  if (!booking.email) return;
  if (!process.env.RESEND_API_KEY) {
    console.warn("[Email] RESEND_API_KEY mancante. Promemoria non inviato.");
    return;
  }

  const content = `
    <h1 style="font-size:24px;font-weight:700;color:#F0F0F2;margin:0 0 8px;letter-spacing:1px;">
      📋 È quasi l'ora della revisione!
    </h1>
    <p style="color:rgba(240,240,242,0.55);font-size:14px;margin:0 0 24px;">
      Ciao ${booking.client}, è passato quasi un anno dalla tua ultima revisione e collaudo.
      Ricordati di rinnovarla per restare in regola e viaggiare in sicurezza!
    </p>

    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:20px;margin:20px 0;">
      <p style="color:rgba(240,240,242,0.7);font-size:14px;margin:0 0 12px;">
        <strong style="color:#F0F0F2;">Ultima revisione effettuata:</strong>
        ${formatDate(booking.date)}
      </p>
      <p style="color:rgba(240,240,242,0.55);font-size:13px;margin:0;">
        La revisione va rinnovata ogni anno. Non aspettare l'ultimo momento —
        prenota subito il tuo appuntamento!
      </p>
    </div>

    <div style="background:rgba(232,16,46,0.08);border:1px solid rgba(232,16,46,0.2);border-radius:10px;padding:16px;margin-top:20px;">
      <p style="color:rgba(240,240,242,0.7);font-size:13px;margin:0;">
        📞 Chiamaci: <strong style="color:#F0F0F2;">+39 347 793 8753</strong><br/>
        🕐 Orari: Lun–Ven 08:00–18:00, Sab 08:00–13:00
      </p>
    </div>

    <div style="text-align:center;margin-top:28px;">
      <a href="https://meccatronica-maccioni.it/#prenota"
         style="display:inline-block;background:#E8102E;color:white;padding:12px 32px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.5px;">
        Prenota la Revisione
      </a>
    </div>`;

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: booking.email,
      subject: "Promemoria: è quasi l'ora della revisione — Meccatronica Maccioni",
      html: emailWrapper(content),
    });
    console.log(`[Email] Promemoria revisione inviato a ${booking.email}`);
  } catch (err) {
    console.error("[Email] Errore invio promemoria revisione:", err);
  }
}
