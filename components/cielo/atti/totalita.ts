import * as THREE from "three";
import { LUCE, type Atto, type Qualita, type Vista } from "../atto";
import { lerp, passo } from "../kit";
import { sottoLuna } from "../luna";
import { melanzaneDi } from "../pizze";
import { makePolvere } from "../scenografia";

/** Serve prima della pizza: la luna si inquadra da subito */
export const vistaEroe = (k: number, stretto: boolean): Vista => ({ az: lerp(-8, 20, k), el: lerp(58, 40, k), t: [0, 0.03, 0], w: lerp(2.35, stretto ? 2.5 : 2.6, k), h: lerp(2.35, 2.2, k) });
/** 0 · La pizza è il sole: la luna si sposta e resta lei, la melanzane della loro foto col marchio */
export async function totalita(q: Qualita): Promise<Atto> {
  const group = new THREE.Group(), pz = await melanzaneDi(q.renderer, q), gira = new THREE.Group();
  gira.add(pz.group); group.add(gira); sottoLuna(gira);
  const pol = makePolvere(q.piccolo ? 160 : 320, [7, 5, 5], 0xffe6b0);
  group.add(pol.mesh);
  return {
    group, inf: pz.inf, apertura: 0.07,
    luce: { ...LUCE, chiave: [0xffd9a0, 5.4, 52, 34], contro: [0xffe9d2, 0.7, -30, 50] },
    banco: { lume: (k) => [lerp(0.55, 0.25, k), lerp(-60, 50, k), 2.1, 0.55], pezzo: [0, 0, 0, -9, 0] }, // sospesa sopra la pietra: nessuna ombra di contatto
    vista: vistaEroe,
    update({ time, p, k, mx, my, fermo }) {
      gira.rotation.set(fermo ? 0 : Math.sin(time * 0.5) * 0.025 + my * 0.12, fermo ? 0.4 : 0.4 + time * 0.05 + k * 0.7, fermo ? 0 : Math.cos(time * 0.42) * 0.025 - mx * 0.12);
      const via = passo(0.18, 1, k); pz.apri(0.007 + via * 0.21);
      pz.fette.forEach(({ g }, i) => { g.position.y = via * (0.05 + 0.09 * Math.sin(i * 2.3)) + (fermo ? 0 : Math.sin(time * 0.9 + i * 1.3) * 0.016 * via); });
      pol.u.uT.value = time; pol.u.uA.value = 0.45 + passo(0, 1, p) * 0.5;
    },
  };
}
