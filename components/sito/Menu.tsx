"use client";
import { useDeferredValue, useMemo, useRef, useState } from "react";
import { bus } from "@/components/cielo/bus";
import { AGGIUNTE, MENU, MISURE, NOTE, ORDINI_WHATSAPP, SPECIALI, VOCI, euro, slug, type Misura, type Pizza } from "@/lib/pizzeria";
import { Chiudi, Fase, Lente } from "./Icone";
import { cambia, useOrdine } from "./ordine";

const piano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, " ").toLowerCase();
const INDICE = MENU.map((c) => ({ ...c, id: slug(c.categoria), pizze: c.pizze.map((p) => ({ ...p, cerca: piano(`${p.nome} ${p.ingredienti}`) })) }));
/** Le schede: prima le speciali, che restano anche nella loro categoria; la ricerca guarda il menu vero e non le conta due volte */
const SCHEDE = [{ categoria: "Pizze Speciali", id: "pizze-speciali", pizze: SPECIALI }, ...INDICE.filter((c) => c.id !== "pizze-speciali")];

function Voce({ p, metro }: { p: Pizza; metro: boolean }) {
  const righe = useOrdine().filter((r) => r.nome === p.nome);
  return (
    <li className="voce">
      <div><h4>{p.nome.split(/(\d[\d/]*)/).map((t, i) => i % 2 ? <span key={i}>{t}</span> : t)}</h4>{p.ingredienti && <p>{p.ingredienti}</p>}</div>
      <div className="prezzi">
        {MISURE.filter((m) => p.prezzi[m.id]).map((m) => {
          const mis: Misura | null = metro ? null : m.id, n = righe.find((r) => r.misura === mis)?.n ?? 0;
          return <button key={m.id} type="button" className={n ? "preso" : ""} aria-label={`Aggiungi ${p.nome}${metro ? "" : `, ${m.nome.toLowerCase()}`}, ${euro(p.prezzi[m.id]!)}${n ? `. Già ${n} nell’ordine` : ""}`} onClick={() => cambia(p.nome, mis, p.prezzi[m.id]!, 1)}>{!metro && <Fase m={m.id} size={15} />}<b>{p.prezzi[m.id]!.toFixed(2).replace(".", ",")}</b>{n > 0 && <em>{n}</em>}</button>;
        })}
      </div>
    </li>
  );
}

/** Tutto il menu: categorie, ricerca per nome o ingrediente, prezzi nelle tre misure */
export default function Menu() {
  const [q, setQ] = useState(""), [cat, setCat] = useState(SCHEDE[0].id), dq = useDeferredValue(q), cima = useRef<HTMLDivElement>(null);
  const trovate = useMemo(() => {
    const parole = piano(dq).split(/[\s,]+/).filter(Boolean);
    return parole.length ? INDICE.map((c) => ({ ...c, pizze: c.pizze.filter((p) => parole.every((w) => p.cerca.includes(w))) })).filter((c) => c.pizze.length) : SCHEDE.filter((c) => c.id === cat);
  }, [dq, cat]);
  const n = trovate.reduce((s, c) => s + c.pizze.length, 0), cerca = dq.trim() !== "";
  const vai = (id: string) => { setQ(""); setCat(id); const e = cima.current; if (e && e.getBoundingClientRect().top < 0) bus.scorri(e.getBoundingClientRect().top + scrollY - 70, true); };
  return (
    <section id="menu" className="menu" aria-labelledby="titolo-menu">
      <div className="menu-testa">
        <h2 id="titolo-menu" className="corsivo">Il menu</h2>
        <p>{VOCI} pizze. Tocca un prezzo per metterla nell’ordine, {ORDINI_WHATSAPP ? "poi lo mandi su WhatsApp o chiami." : "poi chiami e leggi l’elenco."}</p>
        <ul className="misure" aria-label="Misure">{MISURE.map((m) => <li key={m.id}><Fase m={m.id} size={20} />{m.nome}</li>)}</ul>
      </div>
      <div className="filtri" ref={cima}>
        <label className="cerca"><Lente /><span className="sr">Cerca una pizza o un ingrediente</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca: salsiccia, bufala, funghi…" enterKeyHint="search" autoComplete="off" />{q && <button type="button" onClick={() => setQ("")} aria-label="Cancella la ricerca"><Chiudi size={16} /></button>}</label>
        <div className="categorie" role="group" aria-label="Categorie">{SCHEDE.map((c) => <button key={c.id} type="button" aria-pressed={!cerca && cat === c.id} onClick={() => vai(c.id)}>{c.categoria.replace("Pizze ", "").replace(/^./, (x) => x.toUpperCase())}<small>{c.pizze.length}</small></button>)}</div>
      </div>
      <p className="sr" role="status">{cerca ? `${n} pizze trovate` : ""}</p>
      {trovate.map((c) => <div key={c.id} className="gruppo"><h3>{c.categoria}</h3><ul>{c.pizze.map((p) => <Voce key={p.nome} p={p} metro={c.id === "pizze-al-metro"} />)}</ul></div>)}
      {!n && <p className="vuoto">Nessuna pizza con “{dq.trim()}”. Prova con un solo ingrediente.</p>}
      <details className="aggiunte"><summary>Aggiunte, pizza gigante, surgelati e panettoni</summary><ul>{AGGIUNTE.map((a) => <li key={a}>{a}</li>)}<li>Pizza gigante: il doppio del prezzo della grande</li>{NOTE.map((a) => <li key={a}>{a}</li>)}<li>A Natale ci sono i panettoni: crema al cioccolato, crema al pistacchio, arancia candita e gocce di cioccolato. Si prenotano.</li><li>Allergie o intolleranze: dillo alla pizzeria quando ordini.</li></ul></details>
    </section>
  );
}
