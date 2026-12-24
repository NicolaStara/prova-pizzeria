import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// In-memory rate limiter (si azzera al riavvio del server)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function rateLimit(ip: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true; // allowed
  }

  if (entry.count >= maxRequests) return false; // blocked

  entry.count++;
  return true;
}

function getIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method;
  const ip = getIp(request);

  // Rate limit: POST /api/bookings → max 10 prenotazioni/ora per IP
  if (pathname === "/api/bookings" && method === "POST") {
    if (!rateLimit(ip + ":booking", 10, 60 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Troppi tentativi. Riprova tra un'ora." },
        { status: 429 }
      );
    }
  }

  // Rate limit: POST /api/admin/login → max 5 tentativi/15min per IP
  if (pathname === "/api/admin/login" && method === "POST") {
    if (!rateLimit(ip + ":login", 5, 15 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Troppi tentativi. Riprova tra 15 minuti." },
        { status: 429 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/bookings", "/api/admin/login"],
};
