import { NextResponse } from "next/server";
import { getReviewsCollection } from "@/lib/models/review";

function securityHeaders() {
  return { "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY" };
}

// ── GET — valida un token e restituisce dati minimi per il form ──────────────

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  // Validazione formato UUID (sicurezza: evita injection e query inutili)
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!UUID_REGEX.test(token)) {
    return NextResponse.json({ error: "Token non valido" }, { status: 404, headers: securityHeaders() });
  }

  try {
    const collection = await getReviewsCollection();
    const doc = await collection.findOne({ token });

    if (!doc) {
      return NextResponse.json({ error: "Token non trovato" }, { status: 404, headers: securityHeaders() });
    }

    if (new Date() > doc.tokenExpiresAt) {
      return NextResponse.json({ error: "Token scaduto" }, { status: 410, headers: securityHeaders() });
    }

    if (doc.tokenUsed) {
      return NextResponse.json({ error: "Token già utilizzato" }, { status: 409, headers: securityHeaders() });
    }

    // Restituisce solo i dati necessari per il form (no dati sensibili)
    return NextResponse.json(
      { client: doc.client, service: doc.service },
      { headers: securityHeaders() }
    );
  } catch (err) {
    console.error("[GET /api/reviews/token]", err);
    return NextResponse.json({ error: "Errore server" }, { status: 500, headers: securityHeaders() });
  }
}
