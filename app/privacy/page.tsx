import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Informativa sulla privacy ai sensi del GDPR - Meccatronica di Maccioni Beniamino",
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <div className="legal-page">
      <div className="legal-container">
        <div className="legal-back">
          <Link href="/">← Torna al sito</Link>
        </div>

        <h1 className="legal-title">Privacy Policy</h1>
        <p className="legal-updated">Ultimo aggiornamento: gennaio 2026</p>

        <div className="legal-content">
          <section>
            <h2>1. Titolare del Trattamento</h2>
            <p>
              <strong>B.M. Meccatronica di Maccioni Beniamino</strong><br />
              Via Andromeda 14, 09016 Iglesias (SU)<br />
              P.IVA: 03983600929<br />
              Email: maccionibeniamino@gmail.com<br />
              Tel: +39 347 793 8753
            </p>
          </section>

          <section>
            <h2>2. Tipologie di Dati Raccolti</h2>
            <p>Il presente sito raccoglie i seguenti dati personali:</p>
            <ul>
              <li><strong>Dati di contatto</strong> (nome, numero di telefono) forniti tramite il modulo di contatto o il sistema di prenotazione</li>
              <li><strong>Dati di navigazione</strong> raccolti automaticamente (indirizzo IP, browser, pagine visitate) tramite strumenti di analisi</li>
              <li><strong>Cookie</strong> tecnici e analitici (vedi Cookie Policy)</li>
            </ul>
          </section>

          <section>
            <h2>3. Finalità del Trattamento</h2>
            <p>I dati raccolti vengono utilizzati per:</p>
            <ul>
              <li>Gestire le prenotazioni e le richieste di intervento</li>
              <li>Rispondere alle comunicazioni degli utenti</li>
              <li>Migliorare l&apos;esperienza di utilizzo del sito (analisi statistiche anonime)</li>
              <li>Adempiere agli obblighi di legge</li>
            </ul>
          </section>

          <section>
            <h2>4. Base Giuridica del Trattamento</h2>
            <ul>
              <li><strong>Esecuzione di un contratto</strong> (art. 6 §1 lett. b GDPR) per la gestione delle prenotazioni</li>
              <li><strong>Consenso</strong> (art. 6 §1 lett. a GDPR) per i cookie analitici</li>
              <li><strong>Legittimo interesse</strong> (art. 6 §1 lett. f GDPR) per la sicurezza del sito</li>
            </ul>
          </section>

          <section>
            <h2>5. Conservazione dei Dati</h2>
            <p>
              I dati delle prenotazioni vengono conservati per 5 anni dalla data dell&apos;intervento,
              in conformità agli obblighi fiscali italiani. I dati di navigazione vengono conservati
              per un massimo di 13 mesi.
            </p>
          </section>

          <section>
            <h2>6. Condivisione dei Dati</h2>
            <p>I dati non vengono venduti a terzi. Possono essere condivisi con:</p>
            <ul>
              <li><strong>Hotjar Inc.</strong> — analisi comportamentale del sito (solo con consenso)</li>
              <li><strong>Twilio Inc.</strong> — invio notifiche WhatsApp per conferma prenotazioni</li>
              <li><strong>Resend Inc.</strong> — invio email transazionali</li>
              <li><strong>MongoDB Atlas (MongoDB Inc.)</strong> — archiviazione dati prenotazioni</li>
            </ul>
          </section>

          <section>
            <h2>7. Diritti dell&apos;Interessato</h2>
            <p>In conformità al GDPR, hai il diritto di:</p>
            <ul>
              <li>Accedere ai tuoi dati personali</li>
              <li>Chiedere la rettifica di dati inesatti</li>
              <li>Chiedere la cancellazione dei tuoi dati</li>
              <li>Opporti al trattamento</li>
              <li>Richiedere la portabilità dei dati</li>
              <li>Revocare il consenso in qualsiasi momento</li>
            </ul>
            <p>
              Per esercitare questi diritti, scrivi a:{" "}
              <a href="mailto:maccionibeniamino@gmail.com">maccionibeniamino@gmail.com</a>
            </p>
          </section>

          <section>
            <h2>8. Reclami</h2>
            <p>
              Hai il diritto di proporre reclamo al Garante per la Protezione dei Dati Personali
              (www.garanteprivacy.it) se ritieni che il trattamento dei tuoi dati violi il GDPR.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
