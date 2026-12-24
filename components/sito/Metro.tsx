"use client";
import { useEffect, useState } from "react";
import { bus } from "@/components/cielo/bus";
import { alMetro, euro, type Gusto } from "@/lib/pizzeria";
import { cambia, useOrdine } from "./ordine";

const GUSTI: Gusto[] = ["Margherita", "Terra", "Mare"];
/** Lunghezza e gusti della pizza al metro. Il prezzo è quello del menu, e la pizza nella scena cambia davvero */
export default function Metro() {
  const [intero, setIntero] = useState(true), [a, setA] = useState<Gusto>("Terra"), [b, setB] = useState<Gusto>("Mare"), p = alMetro(intero, a, b), n = useOrdine().find((r) => r.nome === p?.nome)?.n ?? 0;
  useEffect(() => { bus.metro = intero ? 1 : 0.5; bus.gusti = [a, b]; }, [intero, a, b]);
  const scelta = (titolo: string, v: Gusto, set: (g: Gusto) => void, nome: string) => (
    <div className="opzione" role="radiogroup" aria-labelledby={`t-${nome}`}><span id={`t-${nome}`}>{titolo}</span><div className="scelta">{GUSTI.map((g) => <label key={g}><input type="radio" name={nome} checked={v === g} onChange={() => set(g)} /><span>{g}</span></label>)}</div></div>
  );
  return (
    <div className="metro">
      <div className="opzione" role="radiogroup" aria-labelledby="t-lungo"><span id="t-lungo">Quanto lunga</span><div className="scelta">
        <label><input type="radio" name="lungo" checked={!intero} onChange={() => setIntero(false)} /><span>Mezzo metro</span></label>
        <label><input type="radio" name="lungo" checked={intero} onChange={() => setIntero(true)} /><span>Un metro</span></label>
      </div></div>
      {scelta("Da una parte", a, setA, "ga")}{scelta("Dall’altra", b, setB, "gb")}
      {p ? (
        <button type="button" className="btn" onClick={() => cambia(p.nome, null, p.prezzi.grande!, 1)}><span>{n ? "Un’altra" : "Aggiungi all’ordine"}</span><b>{euro(p.prezzi.grande!)}</b>{n > 0 && <em aria-live="polite">{n}<span className="sr"> nell’ordine</span></em>}</button>
      ) : <p className="avviso">Un metro di sola margherita nel menu non c’è. Cambia un lato, o chiedi alla pizzeria.</p>}
      {p?.ingredienti && <p className="piccolo">{p.nome}: {p.ingredienti.toLowerCase()}. I gusti si decidono alla conferma.</p>}
    </div>
  );
}
