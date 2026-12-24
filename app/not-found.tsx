import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pagina non trovata", robots: { index: false } };

export default function NonTrovata() {
  return (
    <main className="buio">
      <h1>Qui è tutto buio</h1>
      <p>Questa pagina non c’è, o ha cambiato indirizzo.</p>
      <div><Link className="btn" href="/">Torna al sito</Link><Link className="btn vuoto-b" href="/#menu">Guarda il menu</Link></div>
    </main>
  );
}
