import * as THREE from "three";
import type { Infornata, Ricetta } from "./forno";
import { basilico, pomodorino } from "./cibo";
import { BASE } from "./pizza";
import { caso, TAU } from "./kit";

export const BUFALINA: Ricetta = { seme: 3, bordo: [0.19, 0.1], velo: 0, sugo: 1, ciuffi: [13, 0.17], brace: 0.72 };

type Posto = { x: number; z: number; y: number; giro: number; k: number };
/** Posti liberi sulla pizza: lontani fra loro e, se si vuole, dai ciuffi di mozzarella */
function posti(inf: Infornata, n: number, o: { seme: number; raggio: number; dist: number; evita?: Posto[]; evitaDist?: number; ciuffi?: number }): Posto[] {
  const rnd = caso(o.seme), out: Posto[] = [];
  for (let i = 0; i < 3000 && out.length < n; i++) {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * o.raggio, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (out.some((p) => Math.hypot(p.x - x, p.z - z) < o.dist)) continue;
    if (o.evita?.some((p) => Math.hypot(p.x - x, p.z - z) < (o.evitaDist ?? o.dist))) continue;
    if (o.ciuffi && inf.ciuffi.some((c) => Math.hypot(c.x - x, c.y - z) < c.z * o.ciuffi!)) continue;
    out.push({ x, z, y: BASE + inf.cotta.quota(x, z), giro: rnd() * TAU, k: rnd() });
  }
  return out;
}

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
/** Scrive la posa di un pezzo in una o più istanze */
export function posa(mm: THREE.InstancedMesh[], i: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy = sx, sz = sx) {
  M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
  for (const m of mm) m.setMatrixAt(i, M);
}
export const segna = (mm: THREE.InstancedMesh[]) => { for (const m of mm) m.instanceMatrix.needsUpdate = true; };
export function istanze(pezzi: [THREE.BufferGeometry, THREE.Material][], n: number, dove: THREE.Object3D) {
  return pezzi.map(([g, m]) => {
    const o = new THREE.InstancedMesh(g, m, n);
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
    dove.add(o);
    return o;
  });
}

/** Pomodorini e basilico della Bufalina, con il posto in cui finisce ognuno */
export function condisciBufalina(inf: Infornata, dove: THREE.Object3D) {
  const po = pomodorino(), foglie = [1, 2, 3].map(basilico);
  const pp = posti(inf, 11, { seme: 5, dist: 0.235, ciuffi: 0.72, raggio: 0.68 });
  const bb = posti(inf, 6, { seme: 9, dist: 0.36, raggio: 0.6, evita: pp, evitaDist: 0.15 });
  const pomi = istanze([[po.buccia, po.mBuccia], [po.taglio, po.mTaglio]], pp.length, dove);
  const basi = foglie.map((f) => istanze([[f.g, f.m]], 2, dove)[0]);
  return {
    pp, bb, pomi, basi,
    pomo: (i: number) => { const p = pp[i], giu = i % 3 === 0; return { x: p.x, y: p.y + (giu ? 0.004 : 0.034), z: p.z, rx: (giu ? Math.PI : 0) + (p.k - 0.5) * 0.4, ry: p.giro, rz: (((p.k * 7) % 1) - 0.5) * 0.4 }; },
    foglia: (i: number) => { const p = bb[i]; return { x: p.x, y: p.y + 0.014, z: p.z, rx: -0.12, ry: p.giro, rz: (p.k - 0.5) * 0.24 }; },
  };
}
