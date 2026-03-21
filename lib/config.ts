export const SITE_CONFIG = {
  name: "Forno Nero",
  shortName: "Forno Nero",
  description:
    "La vera pizza napoletana dal 1987. Impasto a lievitazione naturale, forno a legna e ingredienti DOP. Napoli nel cuore, fuoco nelle mani.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://fornonero.it",
  address: "Via Toledo 42, 80134 Napoli (NA)",
  city: "Napoli",
  region: "Campania",
  country: "IT",
  phone: process.env.NEXT_PUBLIC_PHONE || "+39 081 123 4567",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "39081123456",
  email: process.env.NEXT_PUBLIC_EMAIL || "info@fornonero.it",
  piva: "08123456789",
  lat: 40.8358,
  lng: 14.2488,
  openingHours: ["We-Mo 12:00-15:00", "We-Mo 19:00-00:00"],
} as const;

export const SERVICES = [
  "Margherita Classica",
  "Diavola",
  "Marinara",
  "Quattro Formaggi",
  "Mozzarella di Bufala DOP",
  "Tartufo Nero",
] as const;

export type ServiceType = (typeof SERVICES)[number];
