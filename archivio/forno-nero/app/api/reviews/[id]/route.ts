import { NextResponse } from "next/server";
import { z } from "zod";
import { ObjectId } from "mongodb";
import { cookies } from "next/headers";
import { verifyAdminToken } from "@/lib/auth";
import { getReviewsCollection, reviewToResponse } from "@/lib/models/review";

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

const PatchSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

// ── PATCH — approva o rifiuta (solo admin) ────────────────────────────────────

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "Non autorizzato" },
      { status: 401, headers: securityHeaders() }
    );
  }

  const { id } = await params;
  let objectId: ObjectId;
  try {
    objectId = new ObjectId(id);
  } catch {
    return NextResponse.json(
      { error: "ID non valido" },
      { status: 400, headers: securityHeaders() }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = PatchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Stato non valido" },
      { status: 400, headers: securityHeaders() }
    );
  }

  try {
    const collection = await getReviewsCollection();
    const result = await collection.findOneAndUpdate(
      { _id: objectId },
      {
        $set: {
          status: parsed.data.status,
          ...(parsed.data.status === "approved" ? { approvedAt: new Date() } : {}),
        },
      },
      { returnDocument: "after" }
    );

    if (!result) {
      return NextResponse.json(
        { error: "Recensione non trovata" },
        { status: 404, headers: securityHeaders() }
      );
    }

    return NextResponse.json(reviewToResponse(result), {
      headers: securityHeaders(),
    });
  } catch (err) {
    console.error("[PATCH /api/reviews/[id]]", err);
    return NextResponse.json(
      { error: "Errore interno del server" },
      { status: 500, headers: securityHeaders() }
    );
  }
}

// ── DELETE — elimina recensione (solo admin) ──────────────────────────────────

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "Non autorizzato" },
      { status: 401, headers: securityHeaders() }
    );
  }

  const { id } = await params;
  let objectId: ObjectId;
  try {
    objectId = new ObjectId(id);
  } catch {
    return NextResponse.json(
      { error: "ID non valido" },
      { status: 400, headers: securityHeaders() }
    );
  }

  try {
    const collection = await getReviewsCollection();
    const result = await collection.deleteOne({ _id: objectId });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "Non trovata" },
        { status: 404, headers: securityHeaders() }
      );
    }

    return NextResponse.json({ ok: true }, { headers: securityHeaders() });
  } catch (err) {
    console.error("[DELETE /api/reviews/[id]]", err);
    return NextResponse.json(
      { error: "Errore interno del server" },
      { status: 500, headers: securityHeaders() }
    );
  }
}
