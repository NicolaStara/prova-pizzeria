import { NextResponse } from "next/server";
import { getBookingsCollection } from "@/lib/models/booking";
import { sendRevisioneReminder } from "@/lib/email";

/**
 * Cron job: invia promemoria di revisione ai clienti
 * con "Revisione & Collaudo" completata > 11 mesi fa e con email.
 *
 * Chiamato da Vercel Cron ogni giorno alle 09:00 (vedi vercel.json).
 * Protetto con CRON_SECRET per evitare chiamate non autorizzate.
 */
export async function GET(request: Request) {
  // Verifica il segreto cron (impostato in vercel.json e .env)
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }
  }

  try {
    const collection = await getBookingsCollection();

    // Data limite: 11 mesi fa
    const elevenMonthsAgo = new Date();
    elevenMonthsAgo.setMonth(elevenMonthsAgo.getMonth() - 11);
    const limitDate = elevenMonthsAgo.toISOString().split("T")[0];

    // Trova prenotazioni "Revisione & Collaudo" completate > 11 mesi fa con email
    const bookingsToRemind = await collection
      .find({
        service: "Revisione & Collaudo",
        status: "completed",
        date: { $lte: limitDate },
        email: { $exists: true, $ne: "" },
      })
      .toArray();

    if (bookingsToRemind.length === 0) {
      return NextResponse.json({
        ok: true,
        message: "Nessun promemoria da inviare",
        count: 0,
      });
    }

    // Importa la funzione docToResponse
    const { docToResponse } = await import("@/lib/models/booking");

    let sent = 0;
    let errors = 0;

    for (const doc of bookingsToRemind) {
      try {
        await sendRevisioneReminder(docToResponse(doc));
        sent++;
      } catch {
        errors++;
      }
    }

    console.log(`[CronJob] Revisione reminder: ${sent} inviati, ${errors} errori`);

    return NextResponse.json({
      ok: true,
      message: `Promemoria inviati: ${sent}, errori: ${errors}`,
      count: sent,
    });
  } catch (err) {
    console.error("[CronJob] Errore revision-reminder:", err);
    return NextResponse.json(
      { error: "Errore interno del server" },
      { status: 500 }
    );
  }
}
