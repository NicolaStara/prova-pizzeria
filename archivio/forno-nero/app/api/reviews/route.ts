import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { verifyAdminToken } from "@/lib/auth";
import { getReviewsCollection, reviewToResponse } from "@/lib/models/review";

// ── Sicurezza ────────────────────────────────────────────────────────────────

function securityHeaders() {
  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  };
}

async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  if (!token) return false;
  return verifyAdminToken(token);
}

// ── Schema validazione recensione ────────────────────────────────────────────

const SubmitSchema = z.object({
  token: z.string().uuid("Token non valido"),
  stars: z.number().int().min(1).max(5),
  text: z
    .string()
    .min(10, "Recensione troppo corta (min 10 caratteri)")
    .max(600, "Recensione troppo lunga (max 600 caratteri)")
    .trim()
    // Rimuove tag HTML per prevenire XSS
    .transform((v) => v.replace(/<[^>]*>/g, "")),
  vehicle: z
    .string()
    .min(2, "Inserisci il il nome del piatto ordinato")
    .max(80)
    .trim()
    .transform((v) => v.replace(/<[^>]*>/g, "")),
});

// ── GET — recensioni approvate (pubblico) o tutte (solo admin con ?all=1) ──────

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const wantsAll = searchParams.get("all") === "1";

  // Il parametro ?all=1 è riservato agli admin autenticati
  if (wantsAll && !(await isAdmin())) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 401, headers: securityHeaders() });
  }

  try {
    const collection = await getReviewsCollection();
    const query = wantsAll ? {} : { status: "approved" as const };
    const sort: Record<string, 1 | -1> = wantsAll
      ? { createdAt: -1 }
      : { approvedAt: -1 };

    const docs = await collection.find(query).sort(sort).limit(100).toArray();

    return NextResponse.json(docs.map(reviewToResponse), {
      headers: {
        ...securityHeaders(),
        ...(wantsAll ? {} : { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" }),
      },
    });
  } catch (err) {
    console.error("[GET /api/reviews]", err);
    return NextResponse.json(
      { error: "Errore interno del server" },
      { status: 500, headers: securityHeaders() }
    );
  }
}

// ── POST — invio recensione tramite token ─────────────────────────────────────

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const parsed = SubmitSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dati non validi", details: z.flattenError(parsed.error).fieldErrors },
      { status: 400, headers: securityHeaders() }
    );
  }

  const { token, stars, text, vehicle } = parsed.data;

  try {
    const collection = await getReviewsCollection();

    // Cerca il documento di recensione associato al token
    const reviewDoc = await collection.findOne({ token });

    if (!reviewDoc) {
      return NextResponse.json(
        { error: "Link non valido o già utilizzato" },
        { status: 404, headers: securityHeaders() }
      );
    }

    // Verifica scadenza token (30 giorni)
    if (new Date() > reviewDoc.tokenExpiresAt) {
      return NextResponse.json(
        { error: "Il link per la recensione è scaduto" },
        { status: 410, headers: securityHeaders() }
      );
    }

    // Verifica che il token non sia già stato usato
    if (reviewDoc.tokenUsed) {
      return NextResponse.json(
        { error: "Hai già inviato una recensione per questo intervento" },
        { status: 409, headers: securityHeaders() }
      );
    }

    // Aggiorna il documento con la recensione e segna il token come usato
    await collection.updateOne(
      { token },
      {
        $set: {
          stars,
          text,
          vehicle,
          tokenUsed: true,
          status: "pending",
          createdAt: new Date(),
        },
      }
    );

    return NextResponse.json(
      { ok: true, message: "Recensione inviata. Grazie!" },
      { status: 200, headers: securityHeaders() }
    );
  } catch (err) {
    console.error("[POST /api/reviews]", err);
    return NextResponse.json(
      { error: "Errore interno del server" },
      { status: 500, headers: securityHeaders() }
    );
  }
}
