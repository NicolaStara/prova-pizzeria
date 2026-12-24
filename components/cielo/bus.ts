import type { Gusto } from "./pizze";

/** Stato condiviso tra la scena e l'interfaccia, fuori da React: cambia a ogni fotogramma */
export const bus = {
  press: false,                          // si sta tenendo premuto
  drag: 0,                               // quanto si è trascinato, in radianti
  dragging: false,
  metro: 1,                              // lunghezza scelta della pizza al metro: 0,5 o 1
  gusti: ["Terra", "Mare"] as [Gusto, Gusto], // cosa c'è sopra le due metà
  scorri: (y: number, subito = false) => { scrollTo({ top: y, behavior: subito ? "instant" : "auto" }); },
  ferma: (on: boolean) => { document.documentElement.classList.toggle("fermo", on); }, // blocca lo scroll, con un pannello aperto
};
export const premi = (on: boolean) => { bus.press = on; };
/** Chi vuole aggiornarsi a ogni fotogramma: riceve quanto si sta premendo, da 0 a 1 */
export const onFrame = new Set<(p: number) => void>();
