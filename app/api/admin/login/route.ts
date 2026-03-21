import { NextResponse } from "next/server";
import { z } from "zod";
import { signAdminToken } from "@/lib/auth";
import { getMongoDb } from "@/lib/mongodb";

// TODO: Implementare TOTP/2FA per una sicurezza ancora più elevata.
// Librerie consigliate: otpauth, speakeasy. Richiederebbe un QR code
// al setup e un campo codice nel form di login.

const LoginSchema = z.object({
  password: z.string().min(1),
});

function securityHeaders() {
  return {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
}

async function logLoginAttempt(
  ip: string,
  success: boolean,
  reason?: string
): Promise<void> {
  try {
    const db = await getMongoDb();
    await db.collection("login_attempts").insertOne({
      ip,
      success,
      reason: reason || null,
      timestamp: new Date(),
      userAgent: null, // sarà impostato dalla richiesta
    });
  } catch (err) {
    // Non bloccare il login se il logging fallisce
    console.error("[Security] Errore nel log tentativo login:", err);
  }
}

function getIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

export async function POST(request: Request) {
  const ip = getIp(request);

  // ── CSRF mitigazione via X-Requested-With ──────────────────────────────
  const requestedWith = request.headers.get("x-requested-with");
  if (requestedWith !== "XMLHttpRequest") {
    await logLoginAttempt(ip, false, "CSRF check fallito — header mancante");
    return NextResponse.json(
      { error: "Richiesta non autorizzata" },
      { status: 403, headers: securityHeaders() }
    );
  }

  const body = await request.json().catch(() => ({}));
  const parsed = LoginSchema.safeParse(body);

  if (!parsed.success) {
    await logLoginAttempt(ip, false, "Payload non valido");
    return NextResponse.json(
      { error: "Dati non validi" },
      { status: 400, headers: securityHeaders() }
    );
  }

  const adminPassword = process.env.ADMIN_PASSWORD || "meccatronica2024";

  if (parsed.data.password !== adminPassword) {
    // Delay per prevenire brute force
    await new Promise((r) => setTimeout(r, 500));
    await logLoginAttempt(ip, false, "Password errata");
    return NextResponse.json(
      { error: "Password errata" },
      { status: 401, headers: securityHeaders() }
    );
  }

  const token = await signAdminToken();
  await logLoginAttempt(ip, true);

  const response = NextResponse.json({ ok: true }, { headers: securityHeaders() });
  response.cookies.set("admin_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 60 * 60 * 12, // 12 ore
    path: "/",
  });

  return response;
}
