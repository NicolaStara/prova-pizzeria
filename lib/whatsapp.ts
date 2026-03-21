import twilio from "twilio";
import type { BookingResponse } from "@/lib/models/booking";

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM; // es. whatsapp:+14155238886
const OWNER_WHATSAPP = process.env.OWNER_WHATSAPP; // es. whatsapp:+39333...

/**
 * Invia una notifica WhatsApp al titolare dell'officina
 * quando viene creata una nuova prenotazione.
 * Fire-and-forget: non lancia eccezioni al chiamante.
 */
export async function sendWhatsAppNotification(
  booking: BookingResponse
): Promise<void> {
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP_FROM || !OWNER_WHATSAPP) {
    console.warn(
      "[WhatsApp] Variabili d'ambiente Twilio mancanti. Notifica non inviata."
    );
    return;
  }

  const message =
    `🔧 *Nuova Prenotazione!*\n` +
    `👤 Cliente: ${booking.client}\n` +
    `📅 Data: ${formatDate(booking.date)} alle ${booking.time}\n` +
    `🚗 Servizio: ${booking.service}\n` +
    `📞 Telefono: ${booking.phone}\n` +
    (booking.email ? `📧 Email: ${booking.email}\n` : "") +
    `\nRispondi conferma o annulla dalla dashboard.`;

  try {
    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    await client.messages.create({
      from: TWILIO_WHATSAPP_FROM,
      to: OWNER_WHATSAPP,
      body: message,
    });
    console.log(`[WhatsApp] Notifica inviata per prenotazione ${booking.id}`);
  } catch (err) {
    console.error("[WhatsApp] Errore invio notifica:", err);
    // Non rilanciare l'errore — la prenotazione è già salvata
  }
}

/**
 * Invia al cliente un messaggio WhatsApp con il link per lasciare la recensione.
 * Chiamata automaticamente quando la prenotazione viene marcata come "completata".
 */
export async function sendReviewRequest(
  clientPhone: string,
  clientName: string,
  reviewToken: string
): Promise<void> {
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP_FROM) {
    console.warn("[WhatsApp] Variabili Twilio mancanti. Richiesta recensione non inviata.");
    return;
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://meccatronica-maccioni.it";
  const reviewUrl = `${siteUrl}/recensione/${reviewToken}`;

  const message =
    `Ciao ${clientName}! 👋\n\n` +
    `Il tuo veicolo è pronto e il lavoro è stato completato con successo presso Meccatronica di Maccioni Beniamino.\n\n` +
    `Ci farebbe molto piacere conoscere la tua opinione! Clicca qui per lasciare una recensione (ci vogliono solo 2 minuti):\n` +
    `${reviewUrl}\n\n` +
    `Grazie per aver scelto la nostra officina! 🔧`;

  // Normalizza il numero: rimuove spazi e assicura prefisso internazionale
  const normalizedPhone = clientPhone.replace(/\s/g, "").replace(/^0/, "+39");
  const toWhatsApp = normalizedPhone.startsWith("whatsapp:")
    ? normalizedPhone
    : `whatsapp:${normalizedPhone}`;

  try {
    const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    await client.messages.create({
      from: TWILIO_WHATSAPP_FROM,
      to: toWhatsApp,
      body: message,
    });
    console.log(`[WhatsApp] Richiesta recensione inviata a ${clientPhone}`);
  } catch (err) {
    console.error("[WhatsApp] Errore invio richiesta recensione:", err);
  }
}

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
