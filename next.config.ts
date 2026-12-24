import type { NextConfig } from "next";
import path from "path";

/** Le intestazioni di sicurezza e la cache stanno in public/_headers */
const nextConfig: NextConfig = {
  // Tutte le pagine sono statiche: la build scrive i file pronti in out/, senza bisogno di un server
  output: "export",
  turbopack: {
    root: path.join(__dirname),
  },
  // Non espone il codice sorgente in produzione
  productionBrowserSourceMaps: false,
  // Il sito non usa next/image: il servizio di conversione resta spento
  images: { unoptimized: true },
};

export default nextConfig;
