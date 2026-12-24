"use client";
import { useSyncExternalStore } from "react";
import { euro, LOCALE, type Misura } from "@/lib/pizzeria";

export type Riga = { nome: string; misura: Misura | null; prezzo: number; n: number };
const CHIAVE = "ordine", VUOTO: Riga[] = [];
let righe: Riga[] = VUOTO, letto = false;
const chi = new Set<() => void>();
const salva = (r: Riga[]) => {
  righe = r;
  try { sessionStorage.setItem(CHIAVE, JSON.stringify(r)); } catch { /* navigazione privata: l'ordine resta solo in pagina */ }
  chi.forEach((f) => f());
};
const leggi = () => {
  if (!letto) { letto = true; try { righe = JSON.parse(sessionStorage.getItem(CHIAVE) ?? "[]") as Riga[]; } catch { righe = VUOTO; } }
  return righe;
};
export const useOrdine = () => useSyncExternalStore((f) => { chi.add(f); return () => { chi.delete(f); }; }, leggi, () => VUOTO);
export function cambia(nome: string, misura: Misura | null, prezzo: number, di: number) {
  const r = leggi(), i = r.findIndex((x) => x.nome === nome && x.misura === misura);
  if (i < 0) { if (di > 0) salva([...r, { nome, misura, prezzo, n: di }]); return; }
  salva(r.map((x, k) => (k === i ? { ...x, n: Math.min(30, x.n + di) } : x)).filter((x) => x.n > 0));
}
export const svuota = () => salva(VUOTO);
export const totale = (r: Riga[]) => r.reduce((s, x) => s + x.prezzo * x.n, 0);
export const pezzi = (r: Riga[]) => r.reduce((s, x) => s + x.n, 0);
export function messaggio(r: Riga[], ora: string, nome: string, note: string) {
  const t = [
    "Ciao! Vorrei ordinare:", ...r.map((x) => `• ${x.n} × ${x.nome}${x.misura ? ` (${x.misura === "pezzo" ? "al pezzo" : x.misura})` : ""}`),
    `Totale dal menu: ${euro(totale(r))}`, ora && `Ritiro: ${ora}`, nome.trim() && `Nome: ${nome.trim()}`, note.trim() && `Note: ${note.trim()}`, "Mi confermate? Grazie!",
  ].filter(Boolean).join("\n");
  return `https://wa.me/${LOCALE.wa}?text=${encodeURIComponent(t)}`;
}
