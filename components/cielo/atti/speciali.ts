import * as THREE from "three";
import { LUCE, type Atto, type Qualita } from "../atto";
import { bus } from "../bus";
import { GIRO, LEGNO, ALTO, makeCasa } from "../casa";
import { makeIntarsio } from "../intarsio";
import { DEG, TAU, clamp01, lerp, passo, type V3 } from "../kit";
import { makeConchiglia, makeEclisse, makeMetro, makeNuraghe } from "../pizze";
import { makeVapore } from "../banco";

const ancora = (o: THREE.Object3D, p: V3) => { const v = new THREE.Vector3(); return () => o.localToWorld(v.set(...p)); };

/** 3 · L'Eclisse: dentro il riflesso dell'eclissi, la fetta si stacca e fila */
export async function eclisse(q: Qualita): Promise<Atto> {
  const group = new THREE.Group(), pz = await makeEclisse(q.renderer, q), vap = makeVapore(2.4, 1.9);
  vap.mesh.position.set(0, 0.1, -0.45); group.add(pz.group, vap.mesh);
  return {
    group, inf: pz.inf,
    luce: LUCE, banco: { lume: (k) => [0.42, lerp(-75, 55, k), 1.22, 1], farina: 0.16, pezzo: [0, 0, 0, 1.0, 0.14] },
    vista: (k, stretto) => ({ az: lerp(-26, 34, k), el: lerp(46, 21, passo(0, 0.85, k)), t: [0, lerp(0.05, 0.28, k), lerp(0, 0.42, k)], w: lerp(2.6, stretto ? 2.1 : 2.5, k), h: lerp(2.2, 1.75, k) }),
    etichette: {
      crema: [0.52, 1.2, ancora(pz.fetta, [Math.cos(62 * DEG) * 0.93, 0.13, Math.sin(62 * DEG) * 0.93])],
      peperoncini: [0.10, 0.55, ancora(pz.resto, [-0.42, 0.14, -0.28])], guanciale: [0.16, 0.62, ancora(pz.resto, [0.46, 0.08, -0.22])], cardi: [0.22, 0.68, ancora(pz.resto, [-0.10, 0.08, -0.56])],
    },
    update({ k, p, time, fermo, drag }) {
      pz.posa(Math.min(1.16, passo(0.14, 0.95, k) + p * 0.2));
      vap.u.uT.value = fermo ? 3 : time; pz.group.rotation.y = -0.18 + (fermo ? 0 : Math.sin(time * 0.35) * 0.03) + drag * 0.2;
    },
  };
}

/** 4 · Nuraghe: cinque dischi sospesi davanti all'eclissi, che si chiudono in una torre */
export async function nuraghe(q: Qualita): Promise<Atto> {
  const group = new THREE.Group(), pz = await makeNuraghe(q.renderer, { ...q, raggi: Math.round(q.raggi * 0.8) }), vap = makeVapore(2.0, 1.8);
  vap.mesh.position.set(0, 0.5, 0); group.add(pz.group, vap.mesh);
  // l'orlo del disco visto dalla camera, a destra o a sinistra: i dischi girano, l'etichetta no
  let az = 0; const qui = new THREE.Vector3(), orlo = (i: number, lato: number) => () => { pz.dischi[i].getWorldPosition(qui); const r = lato * [0.92, 0.86, 0.74, 0.60, 0.40][i]; return qui.set(qui.x + Math.cos(az) * r, qui.y + 0.05, qui.z - Math.sin(az) * r); };
  return {
    group, inf: pz.inf,
    luce: LUCE, banco: { lume: (k) => [0.40, lerp(70, -60, k), 1.30, 1], farina: 0.12, pezzo: [0, 0, 0, 1.0, 0.5] },
    vista: (k, stretto) => { const c = passo(0.30, 0.85, k); return { az: lerp(-30, 30, k), el: lerp(12, 24, c), t: [0, lerp(1.28, 0.40, c), 0], w: lerp(stretto ? 2.4 : 2.6, 2.7, c), h: lerp(3.3, 1.75, c) }; },
    etichette: { cardoncello: [0.01, 0.40, orlo(0, 1), 1], cipolla: [0.03, 0.44, orlo(1, -1), -1], salsiccia: [0.05, 0.48, orlo(2, 1), 1], patate: [0.07, 0.52, orlo(3, -1), -1], carciofi: [0.09, 0.56, orlo(4, 1), 1], scamorza: [0.86, 1.2, ancora(pz.group, [0.18, 0.86, 0.12])] },
    update({ k, p, time, drag, fermo, mx }) {
      az = (lerp(-30, 30, k) + mx * 7) * DEG + drag;
      pz.posa(Math.max(0, Math.min(1, passo(0.10, 0.92, k)) - p * 0.52));
      vap.u.uT.value = fermo ? 3 : time; vap.u.uA.value = passo(0.7, 0.95, k); pz.group.rotation.y = 0.35 + (fermo ? 0 : time * 0.06) + k * 0.8 + drag * 0.4;
      pz.dischi.forEach((d, i) => { d.position.y += fermo ? 0 : Math.sin(time * 1.1 + i) * 0.014 * (1 - passo(0.2, 0.6, k)) * i; });
    },
  };
}

/** 5 · Conchiglia: il mare di notte, un velo d'acqua sulla pietra, e il pane si apre */
export async function conchiglia(q: Qualita): Promise<Atto> {
  const group = new THREE.Group(), pz = await makeConchiglia(q.renderer, q);
  const vap = makeVapore(2.2, 1.7); vap.mesh.position.set(0, 0.1, -0.2); group.add(pz.group, vap.mesh);
  return {
    group, inf: pz.inf,
    luce: LUCE, banco: { lume: (k) => [0.40, lerp(-70, 60, k), 1.35, 0.8], acqua: 1, pezzo: [0, 0, 0, 1.0, 0.16] },
    vista: (k, stretto) => { const a = passo(0.05, 0.6, k); return { az: lerp(-24, 18, k), el: lerp(22, 40, a), t: [0, lerp(0.16, 0.62, a) - passo(0.72, 1, k) * 0.50, lerp(0, -0.16, a)], w: lerp(2.6, stretto ? 2.25 : 2.7, k), h: lerp(1.7, 3.1, a) - passo(0.72, 1, k) * 1.3 }; },
    etichette: { gamberoni: [0.60, 1.2, ancora(pz.group, [-0.30, 0.20, -0.16])], bottarga: [0.66, 1.2, ancora(pz.group, [0.04, 0.16, 0.50])], affumicati: [0.72, 1.2, ancora(pz.group, [0.52, 0.16, 0.20])] },
    update({ k, p, time, fermo, drag }) {
      const a = passo(0.10, 0.62, k); pz.posa(Math.max(0, Math.min(1, a + (a < 0.5 ? p : -p * 0.55))));
      pz.group.rotation.y = (fermo ? 0 : Math.sin(time * 0.3) * 0.05) + drag * 0.3; vap.u.uT.value = fermo ? 3 : time; vap.u.uA.value = a;
    },
  };
}

/** 6 · Le altre della casa: quattro pizze su un tagliere tondo che gira. Scorrendo ne arriva davanti una alla volta, le altre aspettano sfocate */
export async function casa(q: Qualita): Promise<Atto> {
  const group = new THREE.Group(), pz = await makeCasa(q.renderer, q, q.piccolo), vap = makeVapore(2.2, 1.7); vap.mesh.position.set(0, 0.2, -0.3); group.add(pz.group, vap.mesh);
  const quale = (k: number) => passo(0.195, 0.305, k) + passo(0.445, 0.555, k) + passo(0.695, 0.805, k); // da 0 a 3, con una sosta su ognuna
  const da = (j: number): [number, number] => [j ? j / 4 + 0.05 : -1, j < 3 ? (j + 1) / 4 - 0.035 : 1.2];
  const atto: Atto = {
    group, inf: pz.inf, apertura: 0.030,
    luce: { ...LUCE, ombra: 4.0 }, banco: { lume: (k) => [0.42, lerp(-60, 60, k), 0.95, 1], farina: 0.10, pezzo: [0, -GIRO, 0, LEGNO, ALTO] },
    vista: (k, stretto) => ({ az: lerp(-6, 16, k), el: 37, t: [stretto ? 0 : -0.05, 0.16, stretto ? -0.22 : -0.20], w: stretto ? 2.2 : 2.55, h: 2.2 }),
    etichette: {
      asparagi: [...da(0), pz.segno("asparagi", -0.60, -0.10)], capesante: [...da(0), pz.segno("capesante", 0.05, -0.05)], scampi: [...da(0), pz.segno("scampi", 0.45, 0.35)],
      zucchine: [...da(1), pz.segno("zucchine", -0.70, 0.45)], gamberoni: [...da(1), pz.segno("gamberoni", 0.45, 0.05)],
      carciofi: [...da(2), pz.segno("carciofi", 0.45, -0.25)], bottarga: [...da(2), pz.segno("bottarga", -0.15, 0.25)],
      cardoncello: [...da(3), pz.segno("cardoncello", -0.70, 0.05)], crudo: [...da(3), pz.segno("crudo", 0.15, -0.35)], salsiccia: [...da(3), pz.segno("salsiccia", 0.30, 0.62)],
    },
    update({ k, e, p, time, fermo, drag }) {
      const x = quale(k), j = Math.round(x); bus.casa = j;
      pz.tagliere.rotation.y = -x * (TAU / 4) - e * 1.1 - drag * 0.7 + (fermo ? 0 : Math.sin(time * 0.3) * 0.02);
      pz.alza(j, p < 0.004 ? 0 : passo(0, 0.9, p), fermo ? 0 : time); vap.u.uT.value = fermo ? 3 : time; vap.u.uA.value = 1 - Math.abs(x - j) * 2; atto.vivo = p > 0.004;
    },
  };
  return atto;
}

/** 7 · Al metro: la camera corre radente da un capo all'altro mentre piovono i condimenti, poi si alza e la pizza c'è tutta.
    Il metro è intarsiato nel marmo. Lunghezza e gusti li sceglie chi legge: a ogni cambio ripiove */
export async function metro(q: Qualita): Promise<Atto> {
  const group = new THREE.Group(), pz = await makeMetro(q.renderer, { ...q, raggi: Math.round(q.raggi * 0.8) }), L = (pz.AS + 0.95) * 2, oro = await makeIntarsio(L, q.piccolo);
  const vap = makeVapore(5.2, 1.9); vap.mesh.position.set(0, 0.06, -0.2); oro.mesh.position.set(0, 0.004, 1.34); group.add(pz.group, vap.mesh, oro.mesh);
  let lung = 1, sotto = "", piove = 1, fatto = "";
  const sale = (k: number) => passo(0.46, 0.70, k), qui = (k: number) => lerp(lerp(-1.1, -2.2, lung), lerp(0.7, 1.7, lung), passo(0, 0.54, k));
  const atto: Atto & { banco: NonNullable<Atto["banco"]> } = {
    group, inf: pz.inf, apertura: 0.05,
    luce: { ...LUCE, ombra: 4.6 }, banco: { lume: (k) => [0.35, lerp(-50, 50, k), 1.35, 0.9], farina: 0.14, pezzo: [0, 0, pz.AS, 0.95, 0.12] },
    vista(k, stretto) {
      const v = passo(0, 0.54, k), s = sale(k);
      return { az: lerp(lerp(-74, -58, v), stretto ? -76 : -9, s), el: lerp(lerp(11, 17, v), 52, s), t: [lerp(qui(k), 0, s), lerp(0.12, 0, s), lerp(stretto ? 0 : -0.55, stretto ? 0.05 : 0.24, s)], w: lerp(stretto ? 1.7 : 2.2, stretto ? 2.9 : lerp(4.4, 6.8, lung), s), h: lerp(1.5, stretto ? lerp(2.6, 4.4, lung) : 2.5, s) };
    },
    update({ k, dt, fermo, drag, time }) {
      vap.u.uT.value = fermo ? 3 : time;
      const meta = bus.metro < 0.75 ? 0 : 1, [a, b] = bus.gusti, come = `${a}${b}${meta}`; lung = fermo ? meta : lerp(lung, meta, 1 - Math.exp(-dt * 5)); pz.posa(lung);
      if (sotto !== come) { piove = sotto && !fermo ? 0 : 1; sotto = come; pz.gusto(a, b, !!meta); fatto = ""; }
      piove = Math.min(1, piove + dt / 1.3); atto.vivo = piove < 1 || Math.abs(lung - meta) > 0.002;
      const s = sale(k), dx = pz.group.position.x, fronte = fermo ? 99 : qui(k) + 1.5 + s * 2.4 - dx, ora = `${fronte.toFixed(3)} ${piove.toFixed(3)}`;
      if (ora !== fatto) { fatto = ora; pz.calore.uPosa.value.set(fronte, piove, pz.calore.uPosa.value.z); pz.condisci((x) => Math.min(clamp01((fronte - x) / 1.1), clamp01(piove * 2.2 - (x + 3) * 0.2))); }
      const fin = lerp(0.5, 1, lung), corre = (qui(k) - dx + L / 2 + 0.9) / L; oro.u.uFin.value = fermo ? fin : Math.min(fin, corre + s); oro.u.uPunta.value = fermo ? 0 : 1 - s; oro.mesh.position.x = dx;
      atto.banco.pezzo[2] = lerp(0.57, pz.AS, lung); atto.apertura = lerp(0.05, 0.016, s); pz.group.rotation.y = drag * 0.2;
    },
  };
  return atto;
}
