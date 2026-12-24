import type { MetadataRoute } from "next";
import { LOCALE } from "@/lib/pizzeria";

export const dynamic = "force-static";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: LOCALE.nome, short_name: "L’Eclisse", lang: "it", start_url: "/", display: "browser", background_color: "#0d1124", theme_color: "#12162b",
    icons: [{ src: "/icone/192.png", sizes: "192x192", type: "image/png" }, { src: "/icone/512.png", sizes: "512x512", type: "image/png" }, { src: "/icone/maschera.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
