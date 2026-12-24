import type { Metadata } from "next";
import { Bebas_Neue, Outfit } from "next/font/google";
import "./globals.css";
import CustomCursor from "@/components/CustomCursor";

const bebasNeue = Bebas_Neue({
  weight: "400",
  variable: "--font-bebas",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  preload: true,
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://fornonero.it";

export const metadata: Metadata = {
  title: {
    default: "Forno Nero — La vera pizza napoletana dal 1987",
    template: "%s | Forno Nero",
  },
  description:
    "Pizza napoletana autentica nel cuore di Napoli. Impasto a lievitazione naturale 48h, forno a legna 450°, ingredienti DOP. Prenota il tuo tavolo online.",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  keywords: [
    "pizzeria napoletana Napoli",
    "vera pizza napoletana",
    "forno a legna Napoli",
    "pizza artigianale Napoli",
    "pizza lievito madre",
    "mozzarella bufala DOP",
    "San Marzano DOP",
    "pizzeria centro Napoli",
    "prenota pizza Napoli",
    "pizza gourmet Napoli",
  ],
  openGraph: {
    type: "website",
    locale: "it_IT",
    url: SITE_URL,
    siteName: "Forno Nero",
    title: "Forno Nero — La vera pizza napoletana",
    description: "Impasto a lievitazione naturale, forno a legna, ingredienti DOP. La tradizione napoletana dal 1987.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Forno Nero — La vera pizza napoletana",
    description: "Pizza artigianale napoletana. Lievito madre, forno a legna 450°, ingredienti DOP.",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon.ico" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.json",
};

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${SITE_URL}/#business`,
    name: "Forno Nero",
    description: "Pizzeria napoletana autentica nel cuore di Napoli. Pizza a lievitazione naturale, forno a legna, ingredienti DOP dal 1987.",
    url: SITE_URL,
    telephone: "+39 081 123 4567",
    email: "info@fornonero.it",
    priceRange: "€€",
    currenciesAccepted: "EUR",
    paymentAccepted: "Contanti, Carta di credito, Bancomat",
    servesCuisine: ["Italian", "Neapolitan Pizza"],
    hasMenu: `${SITE_URL}/#menu`,
    acceptsReservations: true,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Via Toledo 42",
      addressLocality: "Napoli",
      addressRegion: "NA",
      postalCode: "80134",
      addressCountry: "IT",
    },
    geo: { "@type": "GeoCoordinates", latitude: 40.8358, longitude: 14.2488 },
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Wednesday","Thursday","Friday","Saturday","Sunday","Monday"], opens: "12:00", closes: "15:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Wednesday","Thursday","Friday","Saturday","Sunday","Monday"], opens: "19:00", closes: "00:00" },
    ],
    aggregateRating: { "@type": "AggregateRating", ratingValue: "4.9", reviewCount: "480" },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Che tipo di impasto usate?",
        acceptedAnswer: { "@type": "Answer", text: "Utilizziamo un impasto a lievitazione naturale con lievito madre, maturazione di 48 ore in frigorifero. Farina di grano 00 Caputo e acqua di sorgente." },
      },
      {
        "@type": "Question",
        name: "Quali ingredienti usate?",
        acceptedAnswer: { "@type": "Answer", text: "Solo ingredienti DOP e IGP: pomodoro San Marzano DOP, Fior di Latte di Agerola, Mozzarella di Bufala Campana DOP, olio extravergine di oliva, basilico fresco." },
      },
      {
        "@type": "Question",
        name: "Posso prenotare un tavolo online?",
        acceptedAnswer: { "@type": "Answer", text: "Sì! Puoi prenotare direttamente tramite il nostro chatbot sul sito, disponibile 24/7. La prenotazione viene confermata via WhatsApp." },
      },
      {
        "@type": "Question",
        name: "Quando siete aperti?",
        acceptedAnswer: { "@type": "Answer", text: "Siamo aperti dal mercoledì al lunedì a pranzo 12:00–15:00 e a cena 19:00–00:00. Chiusi il martedì." },
      },
    ],
  },
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://images.unsplash.com" />
        {jsonLd.map((schema, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
        ))}
        <meta httpEquiv="Content-Security-Policy" content={[
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com",
          "img-src 'self' data: https: blob:",
          "connect-src 'self'",
          "frame-src https://www.google.com https://maps.google.com",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'self'",
        ].join("; ")} />
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta httpEquiv="Referrer-Policy" content="strict-origin-when-cross-origin" />
      </head>
      <body className={`${bebasNeue.variable} ${outfit.variable} antialiased`}>
        <CustomCursor />
        {children}
      </body>
    </html>
  );
}
