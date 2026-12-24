import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Damion } from "next/font/google";
import type { ReactNode } from "react";
import { LOCALE, SITO } from "@/lib/pizzeria";
import "./globals.css";

const testo = Bricolage_Grotesque({ variable: "--testo", subsets: ["latin"], display: "swap" });
const corsivo = Damion({ variable: "--corsivo", subsets: ["latin"], weight: "400", display: "swap" });
const descrizione = "Pizza d’asporto cotta nel forno a legna, in via Vivaldi 14 a Iglesias. Il menu con i prezzi, la Nuraghe a cinque strati, la Conchiglia di mare e la pizza al metro.";

export const metadata: Metadata = {
  title: { default: "Pizzeria L’Eclisse a Iglesias | Pizza d’asporto, forno a legna", template: "%s | Pizzeria L’Eclisse" },
  description: descrizione, metadataBase: new URL(SITO), alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "it_IT", url: "/", siteName: LOCALE.nome, title: "Pizzeria L’Eclisse, Iglesias", description: descrizione },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#12162b", colorScheme: "dark", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function Layout({ children }: { children: ReactNode }) {
  // si parte dalla versione con le fotografie: se c'è JavaScript la si toglie prima ancora di disegnare
  return (
    <html lang="it" className={`${testo.variable} ${corsivo.variable} no-webgl`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: 'document.documentElement.classList.replace("no-webgl","regia")' }} /></head>
      <body>{children}</body>
    </html>
  );
}
