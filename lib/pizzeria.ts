import dati from "./menu.json";

/** Dati del locale, da fonti pubbliche: vedi DA-CONFERMARE.md */
export const LOCALE = {
  nome: "Pizzeria L’Eclisse",
  ragione: "Pizzeria L’Eclisse di Porceddu Katrin", piva: "03532210923",
  via: "Via Vivaldi 14", cap: "09016", citta: "Iglesias", prov: "SU",
  fisso: "0781 877259", fissoTel: "+390781877259",
  cell: "346 878 6048", cellTel: "+393468786048", wa: "393468786048",
  facebook: "https://www.facebook.com/pizzerialeclisse", instagram: "https://www.instagram.com/pizzerialeclisse/",
  mappa: "https://www.google.com/maps/dir/?api=1&destination=Pizzeria+L%27Eclisse%2C+Via+Vivaldi+14%2C+09016+Iglesias+SU",
} as const;
/** Gli ordini arrivano anche su WhatsApp? Con false il sito prepara l’elenco e fa solo telefonare */
export const ORDINI_WHATSAPP: boolean = true;
export const SITO = process.env.NEXT_PUBLIC_SITE_URL || "https://pizzerialeclisse.example";

export type Misura = "grande" | "ridotta" | "pezzo";
export const MISURE: { id: Misura; nome: string; breve: string }[] = [{ id: "pezzo", nome: "Al pezzo", breve: "pezzo" }, { id: "ridotta", nome: "Ridotta", breve: "ridotta" }, { id: "grande", nome: "Grande", breve: "grande" }];
export type Pizza = { nome: string; prezzi: Partial<Record<Misura, number>>; ingredienti: string };
export type Categoria = { categoria: string; pizze: Pizza[] };
export const MENU = dati.menu as Categoria[];
export const AGGIUNTE = dati.aggiunte, NOTE = dati.note;
export const VOCI = MENU.reduce((n, c) => n + c.pizze.length, 0);
export const euro = (n: number) => `€ ${n.toFixed(2).replace(".", ",")}`;
export const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export function pizza(nome: string) {
  for (const c of MENU) for (const p of c.pizze) if (p.nome === nome) return p;
  throw new Error(`Nel menu non c'è: ${nome}`);
}

/** Le pizze della casa: hanno il nome del locale o della zona, o una forma tutta loro. La scelta è del sito, vedi DA-CONFERMARE.md */
export const SPECIALI = ["L’Eclisse", "L’Eclisse di Mare", "Nuraghe, 5 strati sovrapposti", "Conchiglia", "Stella del Sulcis", "Cuore Sardo", "Casareccia"].map(pizza);

export type Gusto = "Margherita" | "Terra" | "Mare";
/** La pizza al metro del menu che corrisponde a due gusti. Un metro di sola margherita non c'è: resta null */
export function alMetro(intero: boolean, a: Gusto, b: Gusto): Pizza | null {
  const m = intero ? "1 m" : "1/2 m", voci = MENU.find((c) => c.categoria === "Pizze al metro")!.pizze;
  const nomi = a === b ? (a === "Margherita" ? [`${m} Margherita`] : [`${m} Farcita di ${a}`]) : [`${m} ${a} / ${b}`, `${m} ${b} / ${a}`];
  return voci.find((p) => nomi.includes(p.nome)) ?? null;
}
