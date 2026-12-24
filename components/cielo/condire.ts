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
  /** ogni forma coi suoi posti; più strati (guscio e mollusco) stanno insieme */
  const semina1 = (dove: THREE.Object3D, strati: Pezzo[], gruppi: Posto[][]) => {
    const tutti: THREE.InstancedMesh[] = [];
    gruppi.forEach((posti, k) => {
      if (!posti.length) return;
      const mm = strati.map(({ g, m }) => semina(g[k], m, posti));
      mm.forEach((m) => dove.add(m)); cadute.push({ mm, posti }); tutti.push(...mm);
    });
    return tutti;
  };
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
      return semina1(dove, strati, gruppi);
    },
    /** pezzi messi uno per uno: distanza dal centro, angolo in gradi, giro rispetto al raggio, ingombro, altezza, inclinazione verso fuori, misura */
    disponi(dove: THREE.Object3D, pezzi: Pezzo | Pezzo[], posti: { d: number; a: number; giro?: number; r?: number; alto?: number; su?: number; s?: number }[]) {
      const strati = Array.isArray(pezzi) ? pezzi : [pezzi]; if (!strati.length) return [];
      const quante = strati[0].g.length, gruppi: Posto[][] = Array.from({ length: quante }, () => []);
      posti.forEach(({ d, a, giro = 0, r = 0, alto = 0.012, su = 0, s = 1 }, i) => {
        const an = (a * TAU) / 360, x = Math.cos(an) * d, z = Math.sin(an) * d; if (r) presi.push([x, z, r]);
        gruppi[i % quante].push({ p: [x, BASE + inf.cotta.quota(x, z) + alto, z], r: [0, -an + (giro * TAU) / 360, su], s });
      });
      return semina1(dove, strati, gruppi);
    },
    /** pezzi già sparsi da altri: si alzano con tutto il resto */
    tieni(dove: THREE.Object3D, { mesh, posti }: { mesh: THREE.InstancedMesh; posti: Posto[] }) { dove.add(mesh); cadute.push({ mm: [mesh], posti }); },
    /** 0 posati, 1 sollevati e sparpagliati in aria, che girano piano */
    alza(k: number, time: number) {
      for (const { mm, posti } of cadute) {
        posti.forEach(({ p, r = [0, 0, 0] as V3, s }, i) => {
          const via = (Math.abs(Math.sin(p[0] * 91.7 + p[2] * 47.3)) * 43758.5) % 1, t = smooth(clamp01(k * 1.35 - via * 0.35)), o = Math.sin(time * 0.9 + via * 20) * 0.03 * t;
          O.position.set(p[0] * (1 + t * 0.16), p[1] + t * (0.22 + via * 0.85) + o, p[2] * (1 + t * 0.16)); O.rotation.set(r[0] + t * (via - 0.5) * 1.6, r[1] + t * (via * 7 % 1 - 0.5) * 2.2, r[2] + t * (via * 13 % 1 - 0.5) * 1.6); O.scale.setScalar(s as number);
          O.updateMatrix(); for (const m of mm) m.setMatrixAt(i, O.matrix);
        });
        for (const m of mm) m.instanceMatrix.needsUpdate = true;
      }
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
/** Quanto è alto, in ogni punto, ciò che c'è già: undefined dove sotto non c'è niente. Si passano i triangoli una volta sola, invece di cercarli per ogni punto */
export function sopra(sotto: THREE.Object3D[], punti: [number, number][]) {
  const LATO = 0.05, chiave = (a: number, b: number) => a * 4096 + b, cella = (x: number) => Math.floor(x / LATO) + 2048, caselle = new Map<number, number[]>(), quote: (number | undefined)[] = punti.map(() => undefined), M = new THREE.Matrix4(), I = new THREE.Matrix4(), P = new THREE.Vector3();
  punti.forEach(([x, z], i) => { const k = chiave(cella(x), cella(z)); const l = caselle.get(k); if (l) l.push(i); else caselle.set(k, [i]); });
  for (const o of sotto) {
    if (!(o instanceof THREE.Mesh)) continue;
    const pos = o.geometry.getAttribute("position"), ix = o.geometry.index, quanti = ix ? ix.count : pos.count, v = new Float32Array(pos.count * 3);
    for (let c = 0; c < (o instanceof THREE.InstancedMesh ? o.count : 1); c++) {
      M.copy(o.matrixWorld); if (o instanceof THREE.InstancedMesh) { o.getMatrixAt(c, I); M.multiply(I); }
      for (let i = 0; i < pos.count; i++) P.fromBufferAttribute(pos, i).applyMatrix4(M).toArray(v, i * 3);
      for (let t = 0; t < quanti; t += 3) {
        const a = (ix ? ix.getX(t) : t) * 3, b = (ix ? ix.getX(t + 1) : t + 1) * 3, d = (ix ? ix.getX(t + 2) : t + 2) * 3, ax = v[a], az = v[a + 2], bx = v[b] - ax, bz = v[b + 2] - az, dx = v[d] - ax, dz = v[d + 2] - az, area = bx * dz - bz * dx;
        if (Math.abs(area) < 1e-12) continue;
        const x1 = cella(ax + Math.max(0, bx, dx)), z0 = cella(az + Math.min(0, bz, dz)), z1 = cella(az + Math.max(0, bz, dz));
        for (let x = cella(ax + Math.min(0, bx, dx)); x <= x1; x++) for (let z = z0; z <= z1; z++) for (const i of caselle.get(chiave(x, z)) ?? []) {
          const px = punti[i][0] - ax, pz = punti[i][1] - az, m = (px * dz - pz * dx) / area, n = (bx * pz - bz * px) / area; if (m < 0 || n < 0 || m + n > 1) continue;
          const y = v[a + 1] + m * (v[b + 1] - v[a + 1]) + n * (v[d + 1] - v[a + 1]); if (y > (quote[i] ?? -Infinity)) quote[i] = y;
        }
      }
    }
  }
  return quote;
}
