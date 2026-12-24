import type * as THREE from "three";
import type { V3 } from "./kit";
import type { Infornata } from "./forno";
import type { Qualita as Q } from "./pizze";
import type { Pezzo } from "./banco";
import type { makePalla } from "./luna";

export type Qualita = Q & { renderer: THREE.WebGLRenderer; piccolo: boolean; /** la palla: prima luna, poi pasta */ luna: ReturnType<typeof makePalla>; /** profondità e messa a fuoco, per le polveri */ obiettivo: Record<"tFondo" | "uCam" | "uFuoco", THREE.IUniform> };

/** k: 0-1 mentre si legge. e: -1-0 mentre entra, 0-1 mentre esce. p: quanto si tiene premuto */
export type Fase = { k: number; e: number; p: number; dt: number; time: number; drag: number; mx: number; my: number; stretto: boolean; fermo: boolean };
export type Luce = {
  /** la luce principale, da dietro: colore, forza, giro e altezza in gradi */
  chiave: [THREE.ColorRepresentation, number, number, number];
  /** il riempimento davanti: colore, forza, direzione rispetto a chi guarda */
  contro: [THREE.ColorRepresentation, number, number, number];
  cielo: [THREE.ColorRepresentation, THREE.ColorRepresentation, number];
  /** ciò che si riflette: sopra, sotto, forza */
  studio: [THREE.ColorRepresentation, THREE.ColorRepresentation, number];
  /** mezzo lato della zona con le ombre */
  ombra: number;
};
/** La stessa luce per tutto il sito, da fotografia di cucina: una finestra calda bassa, dietro e di lato; davanti quasi niente; notte blu attorno */
export const LUCE: Luce = { chiave: [0xffd9a0, 7.4, 38, 27], contro: [0xffe9d2, 0.85, -34, 38], cielo: [0x5f78d8, 0x6a3a1c, 0.34], studio: [0x1c2550, 0x1c0f0a, 0.62], ombra: 3.2 };
export type Vista = { az: number; el: number; t: V3; /** quanto deve starci nel riquadro */ w: number; h: number };
export type Atto = {
  group: THREE.Group;
  luce: Luce;
  /** la lastra blu: farina, acqua, e la sagoma di ciò che ci sta sopra */
  banco?: { /** il faretto sulla pietra: distanza dal centro e raggio (in raggi della pizza), giro in gradi (0 = dietro), forza */ lume?(k: number): [number, number, number, number]; farina?: number; acqua?: number; pezzo: Pezzo; fuoco?: [number, number, number, number] };
  vista(k: number, stretto: boolean): Vista;
  /** quanto è aperto il diaframma: più aperto, più sfuma ciò che sta dietro */ apertura?: number;
  update(f: Fase): void;
  /** etichette ancorate: da quando a quando, dove, e se il cartellino sta di fianco (-1 sinistra, 1 destra) */
  etichette?: Record<string, [number, number, () => THREE.Vector3, (-1 | 1)?]>;
  /** quanto alza la luce, il calore dell'aria e il bagliore: letti a ogni fotogramma */
  effetti?: { afa: number; lampo: number; /** ha polveri sullo strato 2 */ granelli?: boolean };
  /** qualcosa cade o si allunga anche se chi guarda sta fermo: le ombre si rifanno a ogni fotogramma */
  vivo?: boolean;
  /** la superficie infornata: va rifatta se il telefono toglie la scheda video */
  inf?: Infornata;
};
