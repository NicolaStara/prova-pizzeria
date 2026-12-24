import { NextResponse } from "next/server";
import { z } from "zod";
import { ObjectId } from "mongodb";
import { getBookingsCollection, docToResponse } from "@/lib/models/booking";
import { getReviewsCollection } from "@/lib/models/review";
import { SERVICES } from "@/lib/config";
import { sendWhatsAppNotification, sendReviewRequest } from "@/lib/whatsapp";
import { sendBookingConfirmation, sendBookingNotification, sendReviewRequestEmail } from "@/lib/email";

// ── Validation schemas ──────────────────────────────────────────────────────

const CreateSchema = z.object({
  date: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/, "Formato data non valido")),
  time: z
    .string()
    .check(z.regex(/^\d{2}:\d{2}$/))
    .optional()
    .default("09:00"),
  service: z.enum(SERVICES as unknown as [string, ...string[]]),
  client: z.string().min(2, "Nome troppo corto").max(100).trim(),
  phone: z
    .string()
    .min(6, "Telefono non valido")
    .max(20)
    .check(z.regex(/^[0-9\s\+\-\(\)]+$/, "Telefono non valido"))
    .trim(),
  email: z.string().email("Email non valida").optional().or(z.literal("")),
  notes: z.string().max(500).optional(),
});

const PatchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
});

const DeleteSchema = z.object({
  id: z.string().min(1),
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function securityHeaders() {
  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  };
}

function parseId(id: string): ObjectId | null {
  try {
    return new ObjectId(id);
  } catch {
    return null;
  }
}

// ── Handlers ────────────────────────────────────────────────────────────────

export async function GET() {
  try {
    const collection = await getBookingsCollection();
    const docs = await collection
      .find({})
      .sort({ date: 1, time: 1 })
      .toArray();

    return NextResponse.json(docs.map(docToResponse), {
      headers: securityHeaders(),
    });
  } catch (err) {
    console.error("[GET /api/bookings]", err);
    return NextResponse.json(
      { error: "Errore interno del server" },
      { status: 500, headers: securityHeaders() }
    );
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = CreateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dati non validi", details: z.flattenError(parsed.error).fieldErrors },
      { status: 400, headers: securityHeaders() }
    );
  }

  const { date, time, service, client, phone, email, notes } = parsed.data;

  // Valida che la data non sia nel passato
  const today = new Date().toISOString().split("T")[0];
  if (date < today) {
    return NextResponse.json(
      { error: "Non è possibile prenotare per una data passata" },
      { status: 400, headers: securityHeaders() }
    );
  }

  try {
    const collection = await getBookingsCollection();

    const doc = {
      date,
      time,
      service,
      client,
      phone,
      ...(email ? { email } : {}),
      ...(notes ? { notes } : {}),
      status: "pending" as const,
      createdAt: new Date(),
    };

    const result = await collection.insertOne(doc);
    const inserted = await collection.findOne({ _id: result.insertedId });

    if (!inserted) {
      return NextResponse.json(
        { error: "Errore nel recupero della prenotazione" },
        { status: 500, headers: securityHeaders() }
      );
    }

    const booking = docToResponse(inserted);

    // Fire-and-forget: notifiche non bloccanti
    Promise.allSettled([
      sendWhatsAppNotification(booking),
      sendBookingNotification(booking),
      ...(booking.email ? [sendBookingConfirmation(booking)] : []),
    ]).catch(() => {
      // Già gestito internamente in ogni funzione
    });

    return NextResponse.json(booking, {
      status: 201,
      headers: securityHeaders(),
    });
  } catch (err) {
    console.error("[POST /api/bookings]", err);
    return NextResponse.json(
      { error: "Errore interno del server" },
      { status: 500, headers: securityHeaders() }
    );
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = PatchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dati non validi" },
      { status: 400, headers: securityHeaders() }
    );
  }

  const { id, status } = parsed.data;
  const objectId = parseId(id);

  if (!objectId) {
    return NextResponse.json(
      { error: "ID non valido" },
      { status: 400, headers: securityHeaders() }
    );
  }

  try {
    const collection = await getBookingsCollection();
    const result = await collection.findOneAndUpdate(
      { _id: objectId },
      { $set: { status } },
      { returnDocument: "after" }
    );

    if (!result) {
      return NextResponse.json(
        { error: "Non trovato" },
        { status: 404, headers: securityHeaders() }
      );
    }

    const booking = docToResponse(result);

    // Quando una prenotazione viene marcata "completata", genera un token
    // per la recensione e invia le notifiche al cliente (fire-and-forget).
    if (status === "completed") {
      (async () => {
        try {
          const token = crypto.randomUUID();
          const now = new Date();
          const tokenExpiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

          const reviewsCollection = await getReviewsCollection();
          await reviewsCollection.insertOne({
            bookingId: objectId,
            token,
            tokenExpiresAt,
            tokenUsed: false,
            stars: 0,
            text: "",
            vehicle: "",
            client: booking.client,
            service: booking.service,
            status: "pending",
            createdAt: now,
          });

          // Notifica cliente via WhatsApp ed email (se disponibile)
          await Promise.allSettled([
            sendReviewRequest(booking.phone, booking.client, token),
            ...(booking.email ? [sendReviewRequestEmail(booking, token)] : []),
          ]);
        } catch (err) {
          // Potrebbe essere un duplicato (prenotazione già completata) — ignora
          console.warn("[PATCH /api/bookings] Review token skip:", err);
        }
      })();
    }

    return NextResponse.json(booking, {
      headers: securityHeaders(),
    });
  } catch (err) {
    console.error("[PATCH /api/bookings]", err);
    return NextResponse.json(
      { error: "Errore interno del server" },
      { status: 500, headers: securityHeaders() }
    );
  }
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = DeleteSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "ID non valido" },
      { status: 400, headers: securityHeaders() }
    );
  }

  const objectId = parseId(parsed.data.id);

  if (!objectId) {
    return NextResponse.json(
      { error: "ID non valido" },
      { status: 400, headers: securityHeaders() }
    );
  }

  try {
    const collection = await getBookingsCollection();
    const result = await collection.deleteOne({ _id: objectId });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "Non trovato" },
        { status: 404, headers: securityHeaders() }
      );
    }

    return NextResponse.json({ ok: true }, { headers: securityHeaders() });
  } catch (err) {
    console.error("[DELETE /api/bookings]", err);
    return NextResponse.json(
      { error: "Errore interno del server" },
      { status: 500, headers: securityHeaders() }
    );
  }
}
