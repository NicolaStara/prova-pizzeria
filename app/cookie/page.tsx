import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "Informativa sui cookie - Meccatronica di Maccioni Beniamino",
  robots: { index: false },
};

export default function CookiePage() {
  return (
    <div className="legal-page">
      <div className="legal-container">
        <div className="legal-back">
          <Link href="/">← Torna al sito</Link>
        </div>

        <h1 className="legal-title">Cookie Policy</h1>
        <p className="legal-updated">Ultimo aggiornamento: gennaio 2026</p>

        <div className="legal-content">
          <section>
            <h2>Cosa sono i cookie?</h2>
            <p>
              I cookie sono piccoli file di testo che i siti web salvano sul tuo dispositivo durante
              la navigazione. Vengono utilizzati per far funzionare il sito correttamente e per
              raccogliere informazioni sull&apos;utilizzo del sito.
            </p>
          </section>

          <section>
            <h2>Cookie utilizzati su questo sito</h2>

            <h3>Cookie Tecnici (sempre attivi)</h3>
            <p>
              Necessari per il funzionamento del sito. Non richiedono consenso.
            </p>
            <div className="legal-table-wrap">
              <table className="legal-table">
                <thead>
                  <tr><th>Nome</th><th>Scopo</th><th>Durata</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>cookie-consent</code></td>
                    <td>Salva le preferenze cookie dell&apos;utente</td>
                    <td>1 anno</td>
                  </tr>
                  <tr>
                    <td><code>admin_token</code></td>
                    <td>Sessione amministratore (solo area riservata)</td>
                    <td>12 ore</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3>Cookie Analitici (solo con consenso)</h3>
            <p>
              Utilizzati per analizzare il comportamento degli utenti e migliorare il sito.
              Attivati solo se accetti i cookie analitici nel banner.
            </p>
            <div className="legal-table-wrap">
              <table className="legal-table">
                <thead>
                  <tr><th>Nome</th><th>Fornitore</th><th>Scopo</th><th>Durata</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>_hjSessionUser_*</code></td>
                    <td>Hotjar</td>
                    <td>Identifica utenti unici per analisi comportamentale</td>
                    <td>1 anno</td>
                  </tr>
                  <tr>
                    <td><code>_hjSession_*</code></td>
                    <td>Hotjar</td>
                    <td>Sessione corrente di analisi</td>
                    <td>30 minuti</td>
                  </tr>
                  <tr>
                    <td><code>_hjFirstSeen</code></td>
                    <td>Hotjar</td>
                    <td>Prima visita dell&apos;utente</td>
                    <td>Sessione</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <h2>Come gestire i cookie</h2>
            <p>Puoi gestire le tue preferenze in qualsiasi momento:</p>
            <ul>
              <li>
                <strong>Banner cookie</strong> — Alla prima visita puoi scegliere di accettare
                solo i cookie necessari o tutti i cookie. Puoi cambiare scelta cancellando i
                cookie dal browser.
              </li>
              <li>
                <strong>Impostazioni del browser</strong> — Puoi configurare il tuo browser per
                rifiutare tutti i cookie o per ricevere un avviso prima di accettarli.
                Tieni presente che disabilitare i cookie tecnici potrebbe compromettere il
                funzionamento del sito.
              </li>
              <li>
                <strong>Opt-out Hotjar</strong> —{" "}
                <a href="https://www.hotjar.com/legal/compliance/opt-out" target="_blank" rel="noopener noreferrer">
                  Disattiva il tracciamento Hotjar
                </a>
              </li>
            </ul>
          </section>

          <section>
            <h2>Contatti</h2>
            <p>
              Per qualsiasi domanda sui cookie, scrivi a:{" "}
              <a href="mailto:maccionibeniamino@gmail.com">maccionibeniamino@gmail.com</a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
