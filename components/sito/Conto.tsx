"use client";
import { useEffect, useRef, useState } from "react";
import { bus } from "@/components/cielo/bus";
import { ritiri } from "@/lib/orari";
import { LOCALE, ORDINI_WHATSAPP, euro } from "@/lib/pizzeria";
import { Chiudi, Telefono, Whatsapp } from "./Icone";
import { cambia, messaggio, pezzi, svuota, totale, useOrdine } from "./ordine";

/** L'ordine: una barra in basso che si apre in un foglio, da mandare su WhatsApp o da leggere al telefono */
export default function Conto() {
  const r = useOrdine(), n = pezzi(r), dlg = useRef<HTMLDialogElement>(null), [ore, setOre] = useState<string[]>([]), [ora, setOra] = useState(""), [nome, setNome] = useState(""), [note, setNote] = useState("");
  const apri = () => { setOre(ritiri(new Date())); dlg.current?.showModal(); bus.ferma(true); };
  useEffect(() => { if (!n) dlg.current?.close(); document.documentElement.classList.toggle("con-ordine", n > 0); }, [n]);
  return (
    <>
      <div className={`conto${n ? " su" : ""}`} inert={!n}><button type="button" onClick={apri}><em>{n}</em><span>Il tuo ordine</span><b>{euro(totale(r))}</b></button></div>
      <dialog ref={dlg} className="foglio" aria-labelledby="titolo-ordine" onClose={() => bus.ferma(false)} onClick={(e) => { if (e.target === e.currentTarget) dlg.current?.close(); }}>
        <div data-lenis-prevent>
          <header><h2 id="titolo-ordine" className="corsivo">Il tuo ordine</h2><button type="button" className="tondo" onClick={() => dlg.current?.close()} aria-label="Chiudi l’ordine"><Chiudi /></button></header>
          <ul className="righe">{r.map((x) => (
            <li key={`${x.nome}${x.misura}`}><div><b>{x.nome}</b>{x.misura && <small>{x.misura === "pezzo" ? "al pezzo" : x.misura}</small>}</div>
              <div className="quanti"><button type="button" onClick={() => cambia(x.nome, x.misura, x.prezzo, -1)} aria-label={`Togli una ${x.nome}`}>−</button><output>{x.n}</output><button type="button" onClick={() => cambia(x.nome, x.misura, x.prezzo, 1)} aria-label={`Aggiungi una ${x.nome}`}>+</button></div>
              <span>{euro(x.prezzo * x.n)}</span></li>))}</ul>
          <p className="somma"><span>Totale dal menu</span><b>{euro(totale(r))}</b></p>
          {ORDINI_WHATSAPP ? <><div className="campi">
            <label>Ritiro<select value={ora} onChange={(e) => setOra(e.target.value)}><option value="">Appena possibile</option>{ore.map((o) => <option key={o} value={`alle ${o}`}>alle {o}</option>)}</select></label>
            <label>Nome<input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} autoComplete="given-name" placeholder="Per il ritiro" /></label>
            <label className="tutta">Note<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={160} placeholder="Senza cipolla, allergie…" /></label>
          </div>
          <a className="btn" href={messaggio(r, ora, nome, note)} target="_blank" rel="noopener noreferrer"><Whatsapp /><span>Manda su WhatsApp</span></a>
          <a className="btn vuoto-b" href={`tel:${LOCALE.fissoTel}`}><Telefono /><span>Oppure chiama {LOCALE.fisso}</span></a>
          <p className="piccolo">L’ordine vale quando la pizzeria ti risponde. Si apre WhatsApp con il messaggio già scritto: il sito non manda e non conserva niente. <button type="button" className="testo-b" onClick={svuota}>Svuota l’ordine</button></p></> : <>
          <a className="btn" href={`tel:${LOCALE.fissoTel}`}><Telefono /><span>Chiama {LOCALE.fisso}</span></a>
          <p className="piccolo">Si ordina al telefono: tieni aperto l’elenco e leggilo a chi risponde. Resta solo nel tuo browser. <button type="button" className="testo-b" onClick={svuota}>Svuota l’ordine</button></p></>}
        </div>
      </dialog>
    </>
  );
}
