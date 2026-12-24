import type { Metadata } from "next";
import Link from "next/link";
import { LOCALE } from "@/lib/pizzeria";

export const metadata: Metadata = { title: "Privacy", description: "Quali dati usa questo sito: nessun cookie, nessuna statistica.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <main className="foglio-testo">
      <h1>Privacy</h1>
      <p>Questo sito non usa cookie, non raccoglie statistiche e non carica niente da altri siti.</p>
      <h2>L’ordine</h2>
      <p>Le pizze che aggiungi e quello che scrivi per il ritiro restano nel tuo browser. L’elenco si cancella quando chiudi la scheda.</p>
      <p>Per inviarlo si apre WhatsApp col messaggio già scritto: lo leggi e decidi tu se mandarlo. Da quel momento valgono le regole di WhatsApp, e la pizzeria usa il messaggio solo per preparare l’ordine.</p>
      <h2>Chi ospita il sito</h2>
      <p>Il servizio che pubblica queste pagine può registrare l’indirizzo IP di chi le visita, per sicurezza e per il tempo necessario.</p>
      <h2>A chi chiedere</h2>
      <p>{LOCALE.nome}, {LOCALE.via}, {LOCALE.cap} {LOCALE.citta} ({LOCALE.prov}), telefono <a href={`tel:${LOCALE.fissoTel}`}>{LOCALE.fisso}</a>. Puoi chiedere di vedere, correggere o cancellare i tuoi dati, e rivolgerti al <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer">Garante per la privacy</a>.</p>
      <Link className="btn" href="/">Torna al sito</Link>
    </main>
  );
}
