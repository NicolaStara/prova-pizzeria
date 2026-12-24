import * as THREE from "three";
import { LUCE, type Atto, type Qualita } from "../atto";
import { lerp, passo } from "../kit";
import { makePolvere } from "../scenografia";

/** 1 · L'impasto: una luna di pasta che si apre */
export async function impasto({ piccolo, luna }: Qualita): Promise<Atto> {
  const group = new THREE.Group(), { mesh: palla, u } = luna;
  const pol = makePolvere(piccolo ? 140 : 300, [6, 3, 5], 0xfff1da, 1.3);
  pol.mesh.position.y = 1.2;
  group.add(pol.mesh);
  let s = 0, v = 0, prima = 0;
  return {
    group,
    luce: LUCE, banco: { lume: (k) => [lerp(0.7, 0.35, k), lerp(60, -50, k), lerp(2.0, 2.6, k), 1], farina: 1, pezzo: [0, 0, 0, 0.55, 0.35] },
    vista: (k, stretto) => ({ az: lerp(-20, 14, k), el: lerp(stretto ? 2.6 : 5, 22, k), t: [0, lerp(0.74, 0.34, k), 0], w: lerp(2.0, 2.7, k), h: lerp(2.1, 2.1, k) }),
    update({ k, e, p, dt, time, mx, fermo }) {
      // molla: insegue la mano, passa oltre e torna un po' indietro
      const goal = Math.min(1, passo(0.12, 0.95, k) * 0.86 + p * 0.55 + passo(-0.24, -0.12, e) * (1 - passo(-0.12, 0, e)) * 0.16); // quando si posa cede un po'
      if (fermo) s = goal; else { v += ((goal - s) * 46 - v * 6.4) * dt; s += v * dt; }
      u.uS.value = Math.min(1.03, Math.max(0, s));
      u.uOnda.value = lerp(u.uOnda.value, Math.max(-1, Math.min(1, v * 0.5)), 0.2);
      palla.rotation.y += (0.1 + Math.abs(s - prima) * 6) * dt * (fermo ? 0 : 1); prima = s;
      palla.rotation.z = mx * 0.02 * (1 + Math.min(0, e));
      pol.u.uT.value = time * (1 + p); pol.u.uA.value = 0.5 + p * 0.7;
    },
  };
}
