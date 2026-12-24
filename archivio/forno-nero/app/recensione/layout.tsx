import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lascia la tua recensione",
  description: "Condividi la tua esperienza con Meccatronica di Maccioni Beniamino.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RecensioneLayout({ children }: { children: React.ReactNode }) {
  return children;
}
