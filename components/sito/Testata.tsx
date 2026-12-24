"use client";
import { useEffect, useState } from "react";
import { bus } from "@/components/cielo/bus";
import { LOCALE } from "@/lib/pizzeria";
import { Telefono } from "./Icone";
import Stato from "./Stato";

const VOCI = [["#eclisse", "Le speciali", "Le sette pizze della casa"], ["#metro", "Al metro", "Mezzo o intero, due gusti"], ["#menu", "Il menu", "Prezzi e ordine"], ["#stasera", "Dove siamo", "Via Vivaldi\u00a014, Iglesias"]];
export default function Testata() {
  const [aperta, setAperta] = useState(false), [serve, setServe] = useState(false), [arrivata, setArrivata] = useState(false); // l'immagine del bancone si scarica solo se qualcuno apre il menu del telefono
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
      <nav id="voci" aria-label="Principale">
        {/* da telefono: il bancone visto dall’alto, ogni voce accanto alla sua cosa */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {serve && <img className={`bancone${arrivata ? " qui" : ""}`} src="/foto/bancone.webp" alt="" width={1275} height={1700} ref={(e) => { if (e?.complete && e.naturalWidth) setArrivata(true); }} onLoad={() => setArrivata(true)} />}
        <span className="penombra" aria-hidden />
        {VOCI.map(([h, t, d]) => <a key={h} href={h} onClick={() => setAperta(false)}><span>{t}</span><small>{d}</small></a>)}
        <Stato />
      </nav>
      <a className="chiama" href={`tel:${LOCALE.fissoTel}`} aria-label={`Chiama lo ${LOCALE.fisso}`}><Telefono size={16} /><span>Chiama</span></a>
      <button type="button" className="apri" aria-expanded={aperta} aria-controls="voci" onPointerDown={() => setServe(true)} onClick={() => { setServe(true); setAperta(!aperta); }}>{aperta ? "Chiudi" : "Vai a"}</button>
    </header>
  );
}
