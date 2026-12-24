import type { MetadataRoute } from "next";
import { SITO } from "@/lib/pizzeria";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap { return [{ url: SITO }]; }
