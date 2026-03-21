import type { Metadata } from "next";
import { Bebas_Neue, Outfit } from "next/font/google";
import Script from "next/script";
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

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://meccatronica-maccioni.it";
const HOTJAR_ID = process.env.NEXT_PUBLIC_HOTJAR_ID;

export const metadata: Metadata = {
  title: {
    default: "Meccatronica — di Maccioni Beniamino | Officina a Iglesias",
    template: "%s | Meccatronica Iglesias",
  },
  description:
    "Officina meccanica ed elettronica a Iglesias (SU). Tagliandi, diagnostica, preparazione sportiva, impianti elettrici. 25 anni di esperienza. Prenota online.",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  keywords: [
    "officina meccanica Iglesias",
    "meccanico Iglesias",
    "tagliando auto Iglesias",
    "diagnostica auto Iglesias",
    "officina Carbonia",
    "preparazione sportiva auto Sardegna",
    "revisione auto Iglesias",
    "impianto elettrico auto Iglesias",
    "freni sospensioni Iglesias",
    "meccatronica Iglesias",
    "Meccatronica Maccioni",
    "officina meccanica Sulcis",
    "tagliando auto Sardegna",
  ],
  openGraph: {
    type: "website",
    locale: "it_IT",
    url: SITE_URL,
    siteName: "Meccatronica di Maccioni Beniamino",
    title: "Meccatronica — Officina a Iglesias",
    description:
      "Meccanica ed elettronica di precisione. Tagliandi, diagnostica avanzata, preparazione sportiva. Prenota online.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Meccatronica — Officina a Iglesias",
    description: "Meccanica ed elettronica di precisione a Iglesias (SU).",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.json",
};

const jsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "AutoRepair",
    "@id": `${SITE_URL}/#business`,
    name: "Meccatronica di Maccioni Beniamino",
    description: "Officina meccanica ed elettronica a Iglesias (SU). Tagliandi, diagnostica avanzata, preparazione sportiva, revisione e collaudo. Oltre 25 anni di esperienza.",
    url: SITE_URL,
    telephone: "+393477938753",
    email: "maccionibeniamino@gmail.com",
    image: `${SITE_URL}/opengraph-image`,
    logo: `${SITE_URL}/favicon.svg`,
    priceRange: "€€",
    currenciesAccepted: "EUR",
    paymentAccepted: "Contanti, Carta di credito, Bancomat",
    vatID: "IT03983600929",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Via Andromeda 14",
      addressLocality: "Iglesias",
      addressRegion: "SU",
      postalCode: "09016",
      addressCountry: "IT",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 39.2924738,
      longitude: 8.5723516,
    },
    areaServed: [
      { "@type": "City", name: "Iglesias" },
      { "@type": "City", name: "Carbonia" },
      { "@type": "AdministrativeArea", name: "Sulcis-Iglesiente" },
    ],
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday","Tuesday","Wednesday","Thursday","Friday"], opens: "08:00", closes: "18:30" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday"], opens: "08:00", closes: "13:00"  },
    ],
    sameAs: [
      "https://wa.me/393477938753",
    ],
    hasMap: `https://maps.google.com/?q=Via+Andromeda+14,+Iglesias`,
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+393477938753",
      contactType: "customer service",
      availableLanguage: "Italian",
      areaServed: "IT",
    },
    makesOffer: [
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Tagliando Completo" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Preparazione Sportiva" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Impianto Elettrico" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Pneumatici e Assetto" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Freni e Sospensioni" } },
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Revisione e Collaudo" } },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: "Meccatronica di Maccioni Beniamino",
    description: "Officina meccanica ed elettronica a Iglesias (SU)",
    inLanguage: "it-IT",
    publisher: { "@id": `${SITE_URL}/#business` },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Dove si trova l'officina Meccatronica Maccioni?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "L'officina si trova a Iglesias (SU), in Sardegna. Serviamo clienti da tutto il Sulcis-Iglesiente, incluse Carbonia e le zone limitrofe.",
        },
      },
      {
        "@type": "Question",
        name: "Quali servizi offre l'officina?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Offriamo tagliando completo, preparazione sportiva, riparazione impianto elettrico, sostituzione pneumatici e assetto, revisione freni e sospensioni, revisione e collaudo ufficiale. Siamo specializzati in diagnostica avanzata e meccatronica.",
        },
      },
      {
        "@type": "Question",
        name: "Come posso prenotare un appuntamento?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Puoi prenotare direttamente online tramite il nostro calendario sul sito, oppure chiamarci o scriverci su WhatsApp. Il servizio di prenotazione online è disponibile 24/7.",
        },
      },
      {
        "@type": "Question",
        name: "Quali sono gli orari di apertura?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Siamo aperti dal lunedì al venerdì dalle 08:00 alle 18:30 e il sabato dalle 08:00 alle 13:00. Chiusi la domenica.",
        },
      },
      {
        "@type": "Question",
        name: "Fate anche la revisione ufficiale?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Sì, eseguiamo revisioni e collaudi ufficiali. Puoi prenotare direttamente dal nostro sito. La revisione va rinnovata ogni anno: ti ricordiamo automaticamente via WhatsApp o email quando si avvicina la scadenza.",
        },
      },
      {
        "@type": "Question",
        name: "Lavorate su tutte le marche di auto?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Sì, lavoriamo su tutte le marche europee e asiatiche: FIAT, Alfa Romeo, Volkswagen, BMW, Mercedes, Renault, Toyota, Hyundai e molte altre.",
        },
      },
      {
        "@type": "Question",
        name: "Quanto dura la garanzia sui lavori?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Tutti gli interventi sono garantiti 12 mesi o 20.000 km (il termine che si raggiunge prima) su pezzi e manodopera, salvo diverso accordo scritto.",
        },
      },
    ],
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it">
      <head>
        {/* Preconnect per risorse critiche — riduce latenza */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="https://static.hotjar.com" />
        <link rel="dns-prefetch" href="https://maps.google.com" />

        {jsonLd.map((schema, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
          />
        ))}
        {/* Content Security Policy */}
        <meta
          httpEquiv="Content-Security-Policy"
          content={[
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.hotjar.com https://script.hotjar.com",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: https: blob:",
            "connect-src 'self' https://*.hotjar.com https://*.hotjar.io wss://*.hotjar.com",
            "frame-src https://www.google.com https://maps.google.com",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
          ].join("; ")}
        />
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta httpEquiv="X-Frame-Options" content="DENY" />
        <meta httpEquiv="Referrer-Policy" content="strict-origin-when-cross-origin" />
        <meta httpEquiv="Permissions-Policy" content="camera=(), microphone=(), geolocation=()" />
      </head>
      <body className={`${bebasNeue.variable} ${outfit.variable} antialiased`}>
        <CustomCursor />
        {children}

        {/* Hotjar — caricato dopo l'interattività per non bloccare il rendering */}
        {HOTJAR_ID && !isNaN(Number(HOTJAR_ID)) && (
          <Script
            id="hotjar"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `(function(h,o,t,j,a,r){
  h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};
  h._hjSettings={hjid:${Number(HOTJAR_ID)},hjsv:6};
  a=o.getElementsByTagName('head')[0];
  r=o.createElement('script');r.async=1;
  r.src=t+h._hjSettings.hjid+j+h._hjSettings.hjsv;
  a.appendChild(r);
})(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');`,
            }}
          />
        )}
      </body>
    </html>
  );
}
