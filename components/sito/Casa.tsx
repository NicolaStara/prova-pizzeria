"use client";
import { useEffect, useRef, useState } from "react";
import { bus, onFrame } from "@/components/cielo/bus";
import { pizza } from "@/lib/pizzeria";
import Aggiungi from "./Aggiungi";
import { LEGGI } from "./Cielo";
import Premi from "./Premi";

const PIZZE: [string, string][] = [
  ["L’Eclisse di Mare", "Sette cose di mare sulla mozzarella: capesante, scampi, gamberoni, cozze, vongole, asparagi di mare e insalata di mare."],
  ["Stella del Sulcis", "Gamberoni e gamberetti, zucchine, olive taggiasche, ciliegino. La bottarga si gratta a fine cottura."],
  ["Cuore Sardo", "Carciofi freschi e pomodoro. Poi la bottarga, a pioggia, dopo il forno."],
  ["Casareccia", "Cardoncelli, salsiccia fresca e olio piccante. Il prosciutto crudo va sopra quando esce dal forno."],
];
/** Le altre pizze della casa: il tagliere gira scorrendo, toccando un nome o trascinando. Chi è davanti lo dice la scena */
export default function Casa() {
  const [i, setI] = useState(0), qui = useRef<HTMLDivElement>(null), [nome, testo] = PIZZE[i], p = pizza(nome);
  const vai = (n: number) => {
    if (n < 0 || n >= PIZZE.length) return;
    const atto = qui.current!.closest("section")!;
    if (document.documentElement.classList.contains("no-webgl")) { // senza 3D gira la fotografia
      const f = `/foto/6${n ? `-${n}` : ""}`; atto.querySelector<HTMLSourceElement>(".foto source")!.srcset = `${f}-tel.webp`; atto.querySelector<HTMLImageElement>(".foto img")!.src = `${f}.webp`; return setI(n);
    }
    const r = atto.getBoundingClientRect(); bus.scorri(r.top + scrollY + r.height * LEGGI * ((n + 0.5) / PIZZE.length));
  };
  useEffect(() => {
    let prima = 0; const f = () => { if (bus.casa !== prima) setI(prima = bus.casa); };
    onFrame.add(f); bus.gira = (v) => vai(bus.casa + v);
    return () => { onFrame.delete(f); bus.gira = null; };
  }, []);
  return (
    <div className="casa" ref={qui}>
      <h2 key={nome} className="corsivo nome">{nome}</h2>
      <p>{testo}</p>
      <div className="azioni"><Aggiungi p={p} /><Premi azione="Alza i condimenti" /></div>
      <div className="giostra" role="group" aria-label="Altre pizze della casa">{PIZZE.map(([n], j) => <button key={n} type="button" aria-pressed={i === j} onClick={() => vai(j)}>{n}</button>)}</div>
    </div>
  );
}
