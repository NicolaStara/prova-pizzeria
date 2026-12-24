import * as THREE from "three";
import type { Infornata } from "./forno";
import { semina, type Posto } from "./ingredienti";
import { TAU, caso, clamp01, smooth, type V3 } from "./kit";
import { BASE } from "./pizza";
import type { Pezzo } from "./terra";

type Zona = (rnd: () => number) => [number, number];
export const disco = (R: number, r0 = 0): Zona => (rnd) => { const a = rnd() * TAU, q = Math.sqrt((r0 / R) ** 2 + (1 - (r0 / R) ** 2) * rnd()) * R; return [Math.cos(a) * q, Math.sin(a) * q]; };
export const fascia = (x0: number, x1: number, z: number): Zona => (rnd) => [x0 + (x1 - x0) * rnd(), (rnd() * 2 - 1) * z];

/** Un piatto da condire: tiene il conto dei posti presi, così gli ingredienti si toccano ma non si attraversano */
export function piatto(inf: Infornata, seme: number) {
  const rnd = caso(seme), presi: [number, number, number][] = [], cadute: { mm: THREE.InstancedMesh[]; posti: Posto[] }[] = [];
  const O = new THREE.Object3D();
  return {
    presi, rnd,
    /** n pezzi in una zona. r ingombro, alto quanto sta sopra la pasta, storto quanto può inclinarsi, evita: false per ciò che si posa su tutto */
    metti(dove: THREE.Object3D, pezzi: Pezzo | Pezzo[], n: number, o: { zona: Zona; r: number; alto?: number; storto?: number; s?: [number, number]; evita?: boolean; vietato?: (x: number, z: number) => boolean }) {
      const strati = Array.isArray(pezzi) ? pezzi : [pezzi]; if (!strati.length) return [];
      const quante = strati[0].g.length, gruppi: Posto[][] = Array.from({ length: quante }, () => []);
      for (let t = 0, i = 0; t < n * 80 && i < n; t++) {
        const [x, z] = o.zona(rnd);
        if (o.vietato?.(x, z)) continue;
        if (o.evita !== false && presi.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + o.r)) continue;
        if (o.evita !== false) presi.push([x, z, o.r]);
        const st = o.storto ?? 0.12, [s0, s1] = o.s ?? [0.88, 1.14];
        gruppi[i % quante].push({ p: [x, BASE + inf.cotta.quota(x, z) + (o.alto ?? 0.012), z], r: [(rnd() - 0.5) * 2 * st, rnd() * TAU, (rnd() - 0.5) * 2 * st], s: s0 + (s1 - s0) * rnd() });
        i++;
      }
      const tutti: THREE.InstancedMesh[] = [];
      gruppi.forEach((posti, k) => {
        if (!posti.length) return;
        const mm = strati.map(({ g, m }) => semina(g[k], m, posti));
        mm.forEach((m) => dove.add(m)); cadute.push({ mm, posti }); tutti.push(...mm);
      });
      return tutti;
    },
    /** 0 tutto in aria, 1 tutto posato: gli ingredienti piovono uno dopo l'altro. quando: a che punto è la pioggia sopra ogni x */
    cala(k: number, alto = 2.4, quando?: (x: number) => number) {
      for (const { mm, posti } of cadute) {
        posti.forEach(({ p, r = [0, 0, 0] as V3, s }, i) => {
          const via = (Math.abs(Math.sin(p[0] * 91.7 + p[2] * 47.3)) * 43758.5) % 1, t = smooth(clamp01(quando ? quando(p[0]) * 1.35 - via * 0.35 : k * 1.7 - via * 0.7)), su = 1 - t;
          O.position.set(p[0] * (1 + su * 0.5), p[1] + su * alto * (0.7 + via * 0.6), p[2] * (1 + su * 0.5)); O.rotation.set(r[0] + su * (3 + via * 5), r[1] + su * 2, r[2] + su * (via * 6 - 3)); O.scale.setScalar((s as number) * (t > 0 ? 1 : 0.0001));
          O.updateMatrix(); for (const m of mm) m.setMatrixAt(i, O.matrix);
        });
        for (const m of mm) m.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
/** Punti d'appoggio in cima a ciò che c'è già: serve per la polvere di bottarga */
export function sopra(sotto: THREE.Object3D[], punti: [number, number][], alto = 1.2) {
  const r = new THREE.Raycaster(), giu = new THREE.Vector3(0, -1, 0), da = new THREE.Vector3(), out: V3[] = [];
  for (const [x, z] of punti) { r.set(da.set(x, alto, z), giu); const h = r.intersectObjects(sotto, false)[0]; if (h) out.push([h.point.x, h.point.y, h.point.z]); }
  return out;
}
