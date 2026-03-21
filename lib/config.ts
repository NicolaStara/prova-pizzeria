export const SITE_CONFIG = {
  name: "Meccatronica di Maccioni Beniamino",
  shortName: "Meccatronica",
  description:
    "Meccanica ed elettronica di precisione, diagnostica avanzata e passione per i motori. 25 anni di esperienza a Iglesias.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://meccatronica-maccioni.it",
  address: "Via Andromeda 14, 09016 Iglesias (SU)",
  city: "Iglesias",
  region: "Sardinia",
  country: "IT",
  phone: process.env.NEXT_PUBLIC_PHONE || "+393477938753",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "393477938753",
  email: process.env.NEXT_PUBLIC_EMAIL || "maccionibeniamino@gmail.com",
  piva: "03983600929",
  lat: 39.3109,
  lng: 8.5357,
  openingHours: ["Mo-Fr 08:00-18:30", "Sa 08:00-13:00"],
} as const;

export const SERVICES = [
  "Tagliando Completo",
  "Preparazione Sportiva",
  "Impianto Elettrico",
  "Pneumatici & Assetto",
  "Freni & Sospensioni",
  "Revisione & Collaudo",
] as const;

export type ServiceType = (typeof SERVICES)[number];
