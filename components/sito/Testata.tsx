"use client";
import { useEffect, useState } from "react";
import { bus } from "@/components/cielo/bus";
import { LOCALE } from "@/lib/pizzeria";
import { Telefono } from "./Icone";

const VOCI = [["#eclisse", "Le speciali"], ["#metro", "Al metro"], ["#menu", "Il menu"], ["#stasera", "Dove siamo"]];
export default function Testata() {
  const [aperta, setAperta] = useState(false);
  useEffect(() => {
    if (!aperta) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAperta(false), largo = matchMedia("(min-width: 821px)"), chiudi = () => setAperta(false);
    const sotto = [...document.querySelectorAll<HTMLElement>("main, footer, .conto")];
    sotto.forEach((e) => { e.inert = true; }); bus.ferma(true); addEventListener("keydown", esc); largo.addEventListener("change", chiudi);
    return () => { sotto.forEach((e) => { e.inert = false; }); bus.ferma(false); removeEventListener("keydown", esc); largo.removeEventListener("change", chiudi); };
  }, [aperta]);
  return (
    <header className={`testata${aperta ? " aperta" : ""}`}>
      <a href="#inizio" className="nome-breve" onClick={() => setAperta(false)}>L’eclisse</a>
      <nav id="voci" aria-label="Principale">{VOCI.map(([h, t]) => <a key={h} href={h} onClick={() => setAperta(false)}>{t}</a>)}</nav>
      <a className="chiama" href={`tel:${LOCALE.fissoTel}`} aria-label={`Chiama lo ${LOCALE.fisso}`}><Telefono size={16} /><span>Chiama</span></a>
      <button type="button" className="apri" aria-expanded={aperta} aria-controls="voci" onClick={() => setAperta(!aperta)}>{aperta ? "Chiudi" : "Vai a"}</button>
    </header>
  );
}
