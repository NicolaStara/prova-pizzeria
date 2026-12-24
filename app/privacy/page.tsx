import type { Metadata } from "next";
import Link from "next/link";
import { LOCALE, ORDINI_WHATSAPP } from "@/lib/pizzeria";

export const metadata: Metadata = { title: "Privacy", description: "Quali dati usa questo sito: nessun cookie, nessuna statistica.", alternates: { canonical: "/privacy" } };

/** Informativa secondo l'articolo 13 del Regolamento (UE) 2016/679. Va letta e approvata dal titolare: vedi DA-CONFERMARE.md */
export default function Privacy() {
  return (
    <main className="foglio-testo">
      <h1>Privacy</h1>
      <p>Questo sito non usa cookie, non raccoglie statistiche e non carica niente da altri siti. Queste sono le informazioni previste dall’articolo 13 del <a href="https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=it" target="_blank" rel="noopener noreferrer">Regolamento europeo sulla protezione dei dati</a> (GDPR).</p>
      <h2>Chi è il titolare dei dati</h2>
      <p>{LOCALE.ragione}, {LOCALE.via}, {LOCALE.cap} {LOCALE.citta} ({LOCALE.prov}), partita IVA {LOCALE.piva}, telefono <a href={`tel:${LOCALE.fissoTel}`}>{LOCALE.fisso}</a>.</p>
      <h2>L’ordine</h2>
      <p>Le pizze che aggiungi{ORDINI_WHATSAPP && " e quello che scrivi per il ritiro"} restano nel tuo browser. L’elenco si cancella quando chiudi la scheda.</p>
      {ORDINI_WHATSAPP ? <>
        <p>Per inviarlo si apre WhatsApp col messaggio già scritto: lo leggi e decidi tu se mandarlo. Se lo mandi, la pizzeria riceve il tuo numero, il nome che hai sul profilo e quello che hai scritto. Li usa per preparare l’ordine e risponderti, perché sei tu a chiederlo (articolo 6, paragrafo 1, lettera b), e li tiene il tempo che serve a gestirlo, salvo obblighi di legge. Non li cede ad altri.</p>
        <p>Se segnali un’allergia, l’informazione serve solo a preparare la pizza giusta. Se preferisci non scriverla, dilla al telefono.</p>
        <p>I messaggi passano da WhatsApp, che segue la <a href="https://www.whatsapp.com/legal/privacy-policy-eea" target="_blank" rel="noopener noreferrer">propria informativa</a>.</p>
      </> : <p>Si ordina al telefono. Il nome che lasci serve solo a preparare l’ordine e a consegnartelo, perché sei tu a chiederlo (articolo 6, paragrafo 1, lettera b).</p>}
      <h2>Chi ospita il sito</h2>
      <p>Il servizio che pubblica queste pagine può registrare l’indirizzo IP di chi le visita, per far funzionare il sito e proteggerlo (articolo 6, paragrafo 1, lettera f), solo per il tempo necessario.</p>
      <h2>I tuoi diritti</h2>
      <p>Puoi chiedere alla pizzeria di vedere, correggere, cancellare o ricevere i tuoi dati, di limitarne l’uso o di opporti. Se qualcosa non va puoi fare reclamo al <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer">Garante per la protezione dei dati personali</a>.</p>
      <p>Alcuni ingredienti in 3D partono da scansioni di altri autori: <a href="/licenze.txt">licenze</a>.</p>
      <Link className="btn" href="/">Torna al sito</Link>
    </main>
  );
}
