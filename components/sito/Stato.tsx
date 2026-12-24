"use client";
import { useEffect, useState } from "react";
import { stato } from "@/lib/orari";

/** Aperti o chiusi, adesso, a Iglesias */
export default function Stato() {
  const [s, setS] = useState<ReturnType<typeof stato> | null>(null);
  useEffect(() => { const f = () => setS(stato(new Date())); f(); const id = setInterval(f, 30_000); return () => clearInterval(id); }, []);
  return <p className={`stato${s?.aperto ? " si" : ""}`}>{s?.testo ?? "Dalle 17:00 alle 22:00, martedì chiuso"}</p>;
}
