"use client";
import { euro, type Misura, type Pizza } from "@/lib/pizzeria";
import { cambia, useOrdine } from "./ordine";

/** Il pulsante con il prezzo vero, che mette la pizza nell'ordine */
export default function Aggiungi({ p, misura = "grande", nome }: { p: Pizza; misura?: Misura; nome?: string }) {
  const n = useOrdine().find((r) => r.nome === p.nome && r.misura === misura)?.n ?? 0, prezzo = p.prezzi[misura]!;
  return <button type="button" className="btn" onClick={() => cambia(p.nome, misura, prezzo, 1)}><span>{n ? "Un’altra" : nome ?? "Aggiungi all’ordine"}</span><b>{euro(prezzo)}</b>{n > 0 && <em aria-live="polite">{n}<span className="sr"> nell’ordine</span></em>}</button>;
}
