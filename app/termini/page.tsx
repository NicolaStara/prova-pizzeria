import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Termini di Servizio",
  description: "Termini e condizioni di utilizzo - Meccatronica di Maccioni Beniamino",
  robots: { index: false },
};

export default function TerminiPage() {
  return (
    <div className="legal-page">
      <div className="legal-container">
        <div className="legal-back">
          <Link href="/">← Torna al sito</Link>
        </div>

        <h1 className="legal-title">Termini di Servizio</h1>
        <p className="legal-updated">Ultimo aggiornamento: gennaio 2026</p>

        <div className="legal-content">
          <section>
            <h2>1. Informazioni Generali</h2>
            <p>
              Il presente sito web è gestito da <strong>B.M. Meccatronica di Maccioni Beniamino</strong>,
              con sede legale in Via Andromeda 14, 09016 Iglesias (SU), P.IVA 03983600929.
              Utilizzando questo sito accetti i presenti Termini di Servizio.
            </p>
          </section>

          <section>
            <h2>2. Prenotazioni Online</h2>
            <ul>
              <li>Le prenotazioni effettuate tramite il sito sono da considerarsi <strong>richieste preliminari</strong> e non costituiscono un contratto vincolante fino alla conferma da parte dell&apos;officina</li>
              <li>La conferma viene inviata via email e/o WhatsApp entro le successive ore lavorative</li>
              <li>L&apos;officina si riserva il diritto di rifiutare prenotazioni per indisponibilità o cause di forza maggiore</li>
              <li>In caso di impossibilità a presentarsi, si prega di comunicarlo con almeno 24 ore di anticipo</li>
            </ul>
          </section>

          <section>
            <h2>3. Preventivi e Prezzi</h2>
            <p>
              I prezzi indicati sul sito, se presenti, sono da intendersi come indicativi.
              Il preventivo definitivo viene fornito dopo ispezione del veicolo da parte dei tecnici.
              I prezzi sono IVA inclusa salvo diversa indicazione.
            </p>
          </section>

          <section>
            <h2>4. Garanzie sui Lavori</h2>
            <p>
              Tutti gli interventi eseguiti presso la nostra officina sono garantiti per
              <strong> 12 mesi o 20.000 km</strong> (il termine che si raggiunge prima) su pezzi
              e manodopera, salvo diverso accordo scritto. La garanzia decade in caso di:
            </p>
            <ul>
              <li>Manomissione o intervento di terzi successivo al nostro lavoro</li>
              <li>Utilizzo improprio del veicolo</li>
              <li>Danni da incidente o cause esterne</li>
            </ul>
          </section>

          <section>
            <h2>5. Responsabilità</h2>
            <p>
              Meccatronica di Maccioni Beniamino declina ogni responsabilità per:
            </p>
            <ul>
              <li>Danni indiretti o consequenziali derivanti dall&apos;uso del sito</li>
              <li>Interruzioni temporanee del servizio web</li>
              <li>Inesattezze nelle informazioni pubblicate (che potrebbero essere soggette ad aggiornamento)</li>
            </ul>
          </section>

          <section>
            <h2>6. Proprietà Intellettuale</h2>
            <p>
              Tutti i contenuti presenti su questo sito (testi, grafica, loghi, codice) sono di
              proprietà di Meccatronica di Maccioni Beniamino e sono protetti dalla normativa
              sul diritto d&apos;autore. È vietata la riproduzione senza autorizzazione scritta.
            </p>
          </section>

          <section>
            <h2>7. Legge Applicabile</h2>
            <p>
              I presenti Termini sono regolati dalla legge italiana. Per qualsiasi controversia
              è competente il Foro di Cagliari.
            </p>
          </section>

          <section>
            <h2>8. Contatti</h2>
            <p>
              Per qualsiasi domanda:{" "}
              <a href="mailto:maccionibeniamino@gmail.com">maccionibeniamino@gmail.com</a>
              {" "}— Tel: <a href="tel:+393477938753">+39 347 793 8753</a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
