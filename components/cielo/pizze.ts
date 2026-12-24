import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { basilico, cibo, trama } from "./cibo";
import { disco, fascia, piatto, sopra } from "./condire";
import { colonna, inforna, type Infornata } from "./forno";
import { filature, matMollica, melanzana, rumore, sasso, semina } from "./ingredienti";
import { DEG, TAU, caso, lerp, passo, type V3 } from "./kit";
import * as mare from "./mare";
import { BASE, makePizza, ombreggia, taglio, type Calore, type Contatto } from "./pizza";
import * as terra from "./terra";

/** pausa: lascia passare un fotogramma fra un pezzo di lavoro e l'altro, così la pagina non si ferma mentre si cucina */
export type Qualita = { mappa: number; raggi: number; giri: number; pausa: () => Promise<void> };

/* ── La pizza della loro foto, quella col logo al centro ──
   Angoli dei sei tagli e centri delle melanzane sono misurati sulla fotografia (raggio della pizza = 1). */
const TAGLI = [-90, -33, 22, 92, 166, 221, 270], FETTE: [number, number, number][] = [[0.337, -0.607, 0.235], [0.545, -0.079, 0.255], [0.33, 0.49, 0.275], [-0.392, 0.4, 0.285], [-0.573, -0.225, 0.24], [-0.235, -0.607, 0.25]];
export async function makeMelanzane(renderer: THREE.WebGLRenderer, q: Qualita) {
  const inf = await inforna(renderer, { seme: 11, bordo: [0.115, 0.05], velo: 0.86, sugo: 0.45, ciuffi: [0, 0], brace: 1, giallo: 1 }, q.mappa);
  const group = new THREE.Group(), fa = melanzana(), uApre = { value: 0 }, mollica = matMollica("col *= mix(mix(.10, .62, t.y * t.y), 1., uApre);", { uApre }), /* a fette vicine nel taglio non entra luce */ fette: { g: THREE.Group; dir: THREE.Vector2 }[] = [], tagli: THREE.Mesh[] = [];
  let mat: THREE.Material | null = null, fondo: THREE.Material | null = null, dove: Contatto | null = null;
  await q.pausa();
  for (const [i, [x, z, R]] of FETTE.entries()) {
    const da = TAGLI[i] * DEG, a = TAGLI[i + 1] * DEG, m = (da + a) / 2, g = new THREE.Group();
    const p = makePizza(inf, { da, a, raggi: q.raggi, giri: q.giri });
    if (mat && fondo) { p.mat.dispose(); p.su.material = mat as THREE.MeshStandardMaterial; p.fondo.material = fondo as THREE.MeshStandardMaterial; } else { mat = p.mat; fondo = p.fondo.material; dove = p.contatto; }
    g.add(p.group);
    for (const [an, verso] of [[da, 1], [a, -1]] as const) { const t = new THREE.Mesh(taglio(inf, an, verso), mollica); t.castShadow = t.receiveShadow = true; t.name = "taglio"; g.add(t); tagli.push(t); }
    const fetta = fa(R, i + 3, (u, v) => inf.cotta.quota(x + u, z + v) * 0.6);
    fetta.position.set(x, BASE - 0.004, z); g.add(fetta);
    group.add(g); fette.push({ g, dir: new THREE.Vector2(Math.cos(m), Math.sin(m)) });
    await q.pausa();
  }
  ombreggia(renderer, inf, group, dove!);
  return {
    group, fette, inf,
    /** Allarga i tagli: 0 pizza intera, 1 fette ben staccate */
    apri(k: number) { uApre.value = passo(0.02, 0.12, k); for (const t of tagli) t.visible = k > 0.03; // chiusa: del taglio si vede solo la riga scura
      for (const { g, dir } of fette) { g.position.x = dir.x * k; g.position.z = dir.y * k; } },
  };
}

/** La stessa pizza apre e chiude il sito: si cucina una volta sola */
const cotte = new WeakMap<THREE.WebGLRenderer, ReturnType<typeof makeMelanzane>>();
export function melanzaneDi(renderer: THREE.WebGLRenderer, q: Qualita) { let p = cotte.get(renderer); if (!p) cotte.set(renderer, (p = makeMelanzane(renderer, q))); return p; }

/** Pelle e fondo di più pezzi della stessa infornata: un materiale solo */
async function pezzi(inf: Infornata, q: Qualita, tagli: [number, number][], mollica: THREE.Material) {
  let mat: THREE.MeshStandardMaterial | null = null, fondo: THREE.MeshStandardMaterial | null = null, dove: Contatto | null = null, calore: Calore | null = null;
  const fatti: THREE.Group[] = [];
  for (const [da, a] of tagli) {
    await q.pausa();
    const g = new THREE.Group(), p = makePizza(inf, { da, a, raggi: q.raggi, giri: q.giri });
    if (mat && fondo) { p.mat.dispose(); p.fondo.material.dispose(); p.su.material = mat; p.fondo.material = fondo; } else { mat = p.mat; fondo = p.fondo.material; dove = p.contatto; calore = p.calore; }
    g.add(p.group);
    if (a - da < TAU - 1e-4) for (const [an, verso] of [[da, 1], [a, -1]] as const) { const t = new THREE.Mesh(taglio(inf, an, verso), mollica); t.castShadow = t.receiveShadow = true; g.add(t); }
    fatti.push(g);
  }
  await q.pausa();
  return { fatti, dove: dove!, calore: calore! };
}

/* ── L'Eclisse: la fetta che si stacca filando, col bordo ripieno di crema di funghi ── */
export async function makeEclisse(renderer: THREE.WebGLRenderer, q: Qualita) {
  const inf = await inforna(renderer, { seme: 19, bordo: [0.215, 0.125], velo: 0.66, sugo: 1, ciuffi: [9, 0.12], brace: 0.62, giallo: 0.3 }, q.mappa);
  const crema = `
    vec2 e = vec2((c - .47) / .33, (t.y - .50) / .30); float m2 = vn(q * 95.), dentro = smoothstep(1.06, .90, length(e) + (vn(q * 28. + 5.) - .5) * .30);
    vec3 cr = mix(C(222., 196., 152.), C(196., 160., 112.), vn(q * 40. + 3.)); cr = mix(cr, C(92., 60., 38.), smoothstep(.66, .80, vn(q * 74.)) * .8); cr = mix(cr, C(240., 224., 190.), smoothstep(.7, .9, m2) * .5);
    col = mix(col, cr, dentro); h = mix(h, .010 * (1. - dot(e, e)) + m2 * .0022, dentro); ru = mix(ru, .30, dentro);`;
  const DA = 62 * DEG, A = 118 * DEG, M = (DA + A) / 2, { fatti: [resto, fetta], dove } = await pezzi(inf, q, [[A - TAU, DA], [DA, A]], matMollica(crema)), group = new THREE.Group(); // la fetta guarda chi legge (+z)
  group.add(resto, fetta);
  await q.pausa();
  const nellaFetta = (x: number, z: number) => { const a = Math.atan2(z, x); return a > DA && a < A; };
  const dalTaglio = (x: number, z: number) => { const a = Math.atan2(z, x), r = Math.hypot(x, z); return Math.min(...[DA, A].map((t) => (Math.abs(a - t) < 1.5 ? Math.abs(Math.sin(a - t)) * r : 9))); };
  const tavolo = piatto(inf, 23), R = 0.70, roba = [
    [terra.peperoncini(), 7, 2, { r: 0.085, alto: 0.050, storto: 0.35 }],
    [terra.guanciale(), 9, 2, { r: 0.092, alto: 0.014, storto: 0.10 }],
    [terra.cardi(), 9, 2, { r: 0.066, alto: 0.022, storto: 0.18 }],
    [terra.funghi(), 24, 5, { r: 0.050, alto: 0.018, storto: 0.24 }],
    [terra.scaglie(), 13, 3, { r: 0.020, alto: 0.044, storto: 0.45 }],
  ] as const;
  for (const [p, n, m, o] of roba) { await q.pausa(); for (const [dove, quanti, qui] of [[resto, n, false], [fetta, m, true]] as const)
    tavolo.metti(dove, p, quanti, { ...o, zona: disco(R), vietato: (x, z) => nellaFetta(x, z) !== qui || dalTaglio(x, z) < o.r * 0.95 }); }
  ombreggia(renderer, inf, group, dove);
  // fili: partono dal taglio, e qualcuno dalla punta
  const rnd = caso(5), capi = Array.from({ length: 34 }, (_, i) => {
    const an = i % 2 ? DA : A, fuori = i % 2 ? -1 : 1, r = lerp(0.07, 0.72, rnd() ** 0.85), d = 0.012, r1 = Math.max(0.06, r + (rnd() - 0.5) * 0.16), p = (k: number): V3 => { const R = k > 0 ? r : r1, x = Math.cos(an + (fuori * k * d) / R) * R, z = Math.sin(an + (fuori * k * d) / R) * R; return [x, BASE + inf.cotta.quota(x, z) - 0.006, z]; };
    return { a: p(1), b: p(-1) };
  });
  const fili = filature(capi, 7); group.add(fili.mesh);
  const dir = new THREE.Vector3(Math.cos(M), 0, Math.sin(M));
  return {
    group, inf, tavolo, fetta, resto,
    /** 0 pizza intera, 1 fetta sollevata con i fili tesi */
    posa(k: number) {
      const via = passo(0, 1, k), su = passo(0.12, 1, k);
      fetta.position.set(dir.x * via * 0.62, su * 0.40, dir.z * via * 0.62); fetta.rotation.x = su * 0.16; // la punta resta bassa, il bordo sale
      fetta.updateMatrix(); fili.uM.value.copy(fetta.matrix); fili.mesh.visible = k > 0.01;
    },
  };
}

/* ── Nuraghe: cinque dischi intagliati, uno sull'altro, e la scamorza che cola ── */
const STRATI = [1, 0.92, 0.80, 0.65, 0.46], ALTI = [0, 0.165, 0.33, 0.49, 0.635];
/** I dischi si adagiano su quello che hanno sotto: scendono verso l'orlo */
function adagia(g: THREE.BufferGeometry, quanto: number) {
  const p = g.getAttribute("position") as THREE.BufferAttribute, n = g.getAttribute("normal") as THREE.BufferAttribute, N = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) - quanto * (x * x + z * z)); if (n) { N.fromBufferAttribute(n, i); N.set(N.x + 2 * quanto * x * N.y, N.y, N.z + 2 * quanto * z * N.y).normalize(); n.setXYZ(i, N.x, N.y, N.z); } }
}
export async function makeNuraghe(renderer: THREE.WebGLRenderer, q: Qualita) {
  const inf = await inforna(renderer, { seme: 29, bordo: [0.075, 0.026], velo: 0, sugo: 0, ciuffi: [0, 0], brace: 0.62, denti: 15, fondo: 0xf0cf92 }, Math.min(2048, q.mappa));
  const group = new THREE.Group(), tutto = new THREE.Group(), dischi: THREE.Group[] = [], tavoli: ReturnType<typeof piatto>[] = [], GIU = 0.075; tutto.position.y = GIU; group.add(tutto);
  await q.pausa();
  const modello = makePizza(inf, { raggi: Math.round(q.raggi * 0.6), giri: Math.round(q.giri * 0.8) }); adagia(modello.su.geometry, GIU); adagia(modello.fondo.geometry, GIU); modello.fondo.material.side = THREE.DoubleSide;
  const ripieni = [[terra.cardoncelli(), 40, 0.060, 0.026, 1], [terra.cipolla(), 66, 0.026, 0.016, 1], [terra.salsiccia(), 78, 0.032, 0.026, 0.074], [terra.patate(), 26, 0.056, 0.024, 1], [terra.carciofi(), 13, 0.066, 0.012, 1]] as const;
  const gira = (i: number) => i * 1.37 + (i * TAU) / 30, spesso = (i: number) => (i ? 1 / STRATI[i] ** 0.4 : 1);
  for (const [i, R] of STRATI.entries()) {
    await q.pausa();
    const d = new THREE.Group(), pasta = new THREE.Group(), s = spesso(i); // più piccoli ma non più sottili
    for (const m of [modello.su, modello.fondo]) { const c = new THREE.Mesh(m.geometry, m.material); c.castShadow = c.receiveShadow = true; pasta.add(c); }
    pasta.scale.set(R, R * s, R); pasta.rotation.y = gira(i); d.add(pasta);
    const finto = { ...inf, cotta: { ...inf.cotta, quota: (x: number, z: number) => (-GIU * s * (x * x + z * z)) / R } } as Infornata, t = piatto(finto, 40 + i), [p, n, r, alto, m] = ripieni[i], sc: [number, number] = [m * 0.7, m * 1.25];
    t.metti(d, p, n, { zona: disco(R * 0.86, R * 0.12), r: r * 0.86, alto, storto: 0.28, s: sc });
    t.metti(d, p, Math.round(n * 0.7), { zona: disco(R * 0.92, R * 0.5), r: 0, alto: alto + 0.04, storto: 0.5, evita: false, s: sc });
    dischi.push(d); tavoli.push(t); tutto.add(d);
  }
  await q.pausa();
  /* il profilo vero del nuraghe chiuso: per ogni punto, il disco più alto che lo copre col suo ripieno */
  const tetto = (x: number, z: number) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); let y = -GIU; STRATI.forEach((R, i) => { const c = colonna(inf.forma, a + gira(i)); if (r < (c[0] + c[1]) * R) y = Math.max(y, ALTI[i] + BASE - (GIU * spesso(i) * r * r) / R + (r < R * 0.88 ? (i === 4 ? 0.075 : 0.065) : 0.03)); }); return y; };
  const cima = new THREE.Group(), rnd = caso(77), uCola = { value: 1 };
  // fili di scamorza che si incrociano sopra il velo
  const rivolo = (a0: number, r0: number, r1: number, spira: number, w: number, k: number) => {
    const on = rumore(k * 3 + 1), N = 34, y: number[] = [], xz: [number, number][] = [];
    for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + spira * t + on(t * 5, k) * 0.34, r = Math.max(0.01, lerp(r0, r1, t) + on(t * 7, 3, k) * 0.05); xz.push([Math.cos(a) * r, Math.sin(a) * r]); y.push(tetto(...xz[i])); }
    let l = y; for (let g = 0; g < 3; g++) l = l.map((v, i) => Math.max(g ? -9 : v, (l[Math.max(0, i - 1)] + 2 * v + l[Math.min(N, i + 1)]) / 4)); // tende fra un gradino e l'altro
    const c = new THREE.CatmullRomCurve3(xz.map(([x, z], i) => new THREE.Vector3(x, l[i] + w * 0.30, z))), P = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), Nn = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    return trama(9, 60, (u, v) => {
      c.getPoint(v, P); c.getTangent(v, T); S.crossVectors(T, Y).normalize(); Nn.crossVectors(S, T);
      const b = -u * TAU, g = w * (0.62 + 0.42 * on(v * 9, k, 2) + 0.55 * Math.exp(-(((v - 0.93) / 0.06) ** 2))) * Math.min(1, Math.min(v * 14, (1 - v) * 22)) ** 0.5, h = Math.sin(b) > 0 ? 0.62 : 0.5;
      return [P.x + (S.x * Math.cos(b) * 1.25 + Nn.x * Math.sin(b) * h) * g, P.y + (S.y * Math.cos(b) * 1.25 + Nn.y * Math.sin(b) * h) * g, P.z + (S.z * Math.cos(b) * 1.25 + Nn.z * Math.sin(b) * h) * g];
    }, true);
  };
  const rivoli = Array.from({ length: 9 }, (_, i) => { const a = rnd() * TAU, r = lerp(0.12, 0.60, rnd()); return rivolo(a, r, Math.max(0.05, r + (rnd() - 0.5) * 0.3), lerp(0.5, 1.3, rnd()) * (rnd() > 0.5 ? 1 : -1), lerp(0.008, 0.015, rnd()), 40 + i); });
  /* scamorza: un velo solo, che parte dalla cima, segue i gradini e cola giù a lingue */
  const NA = q.mappa > 1500 ? 400 : 260, NR = 48, CIMA = 0.40, onL = rumore(61), lingue = Array.from({ length: 11 }, (_, i) => ({ a: ((i + (rnd() - 0.5) * 0.6) / 11) * TAU, l: [0.44, 0.16, 0.30, 0.50, 0.12, 0.36, 0.22, 0.48, 0.14, 0.40, 0.26][i], w: lerp(0.17, 0.25, rnd()) }));
  const lembo = Array.from({ length: NA + 1 }, (_, i) => { const a = ((i % NA) / NA) * TAU; let s = 0; for (const { a: c, l, w } of lingue) s += (l * Math.exp(-((Math.atan2(Math.sin(a - c), Math.cos(a - c)) / w) ** 6))) ** 3; return CIMA + onL(Math.cos(a) * 2, Math.sin(a) * 2) * 0.08 + Math.cbrt(s); });
  const suolo = (i: number, j: number): V3 => { const r = lembo[i] * Math.max(0.004, j / NR), a = -((i % NA) / NA) * TAU + onL(r * 5, 2) * 0.16 + onL(r * 8, Math.cos((i / NA) * TAU) * 5, Math.sin((i / NA) * TAU) * 5) * 0.10; return [Math.cos(a) * r, 0, Math.sin(a) * r]; };
  let alti = Array.from({ length: NA + 1 }, (_, i) => Array.from({ length: NR + 1 }, (_, j) => { const [x, , z] = suolo(i, j); return tetto(x, z); }));
  await q.pausa();
  for (let g = 0; g < 6; g++) alti = alti.map((l, i) => l.map((v, j) => { const p = alti[(i - 1 + NA) % NA][j], n = alti[(i + 1) % NA][j], d = l[Math.max(0, j - 1)], f = l[Math.min(NR, j + 1)]; return g < 1 ? Math.max(v, p, n, d, f) : (p + n + d + f + v * 2) / 6; })); // prima copre gli spigoli, poi li ammorbidisce
  const velo = trama(NA, NR, (u, v) => { const i = Math.round(u * NA), j = Math.round(v * NR), [x, , z] = suolo(i, j), giu = (lembo[i] - CIMA) / 0.6;
    return [x, alti[i % NA][j] - 0.004 + (0.040 + 0.034 * Math.max(0, giu) * v * v) * Math.sqrt(1 - v ** 4.5) + 0.038 * Math.max(0, giu) * Math.exp(-(((v - 0.86) / 0.09) ** 2)) + onL(x * 7, z * 7, 3) * 0.010, z]; }, true);
  const mScamorza = cibo({ roughness: 0.28, luce: 0.20, doppia: true, rete: true, valori: { uCola }, glsl: `
    float n = vn3(o * 13. + 3.), f = vn3(o * 44.); cA = step(t.y + (n - .5) * .10 * step(uCola, .999), uCola * 1.02); float m = vn3(o * 6. + 30.) * .5 + vn3(o * 15. + 9.) * .35 + f * .15; col = mix(C(255., 236., 184.), C(246., 204., 122.), smoothstep(.25, .85, n)); col = mix(col, C(226., 150., 62.), smoothstep(.50, .70, m) * .85); col = mix(col, C(146., 76., 28.), smoothstep(.65, .82, m) * .8);
    h = f * .0026 + n * .006; ru = mix(.10, .30, f);` });
  const colata = new THREE.Mesh(mergeGeometries([velo, ...rivoli]), mScamorza); colata.receiveShadow = true; cima.add(colata);
  const sagoma = new THREE.Mesh(velo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false })); sagoma.position.y = -0.035; sagoma.castShadow = true; cima.add(sagoma); // l'ombra la fa una copia invisibile appena sotto: un foglio così sottile si macchierebbe della propria
  const pan = terra.salume({ lungo: 0.17, largo: 0.050, magro: [206, 104, 84], magro2: [166, 66, 52], onda: 2.2 });
  const strisce = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + rnd() * 0.4, r = lerp(0.26, 0.66, rnd()), dr = 0.13, giu = tetto(Math.cos(a) * (r - dr), Math.sin(a) * (r - dr)) - tetto(Math.cos(a) * (r + dr), Math.sin(a) * (r + dr)), y = (tetto(Math.cos(a) * (r - dr), Math.sin(a) * (r - dr)) + tetto(Math.cos(a) * (r + dr), Math.sin(a) * (r + dr))) / 2; return { p: [Math.cos(a) * r, y + 0.045, Math.sin(a) * r] as V3, r: [0, -a, -Math.atan2(giu, dr * 2)] as V3, s: lerp(0.85, 1.15, rnd()) }; });
  pan.g.forEach((g, k) => { const l = strisce.filter((_, i) => i % pan.g.length === k), m = semina(g, pan.m, l); cima.add(m); });
  tutto.add(cima);
  return {
    group, inf, dischi, cima, tavoli,
    /** 0 i cinque dischi sospesi, 1 il nuraghe chiuso con la colata */
    posa(k: number) {
      dischi.forEach((d, i) => { const giu = passo(0.08 + i * 0.09, 0.42 + i * 0.09, k); d.position.y = ALTI[i] + (1 - giu) * i * 0.44; d.rotation.y = (1 - giu) * (i % 2 ? -1 : 1) * 0.9; });
      const c = passo(0.60, 0.80, k); cima.position.y = (1 - c) * 2.3; cima.visible = c > 0; uCola.value = lerp(0.12, 1, passo(0.76, 1, k));
    },
  };
}

/* ── Conchiglia: il pane si apre come una valva sul mare ── */
export async function makeConchiglia(renderer: THREE.WebGLRenderer, q: Qualita) {
  const inf = await inforna(renderer, { seme: 37, bordo: [0.115, 0.075], velo: 0.34, sugo: 0.82, ciuffi: [5, 0.10], brace: 0.7, giallo: 0.5, conchiglia: true }, q.mappa);
  await q.pausa();
  const group = new THREE.Group(), sotto = makePizza(inf, { raggi: q.raggi, giri: q.giri }); await q.pausa(); group.add(sotto.group);
  const tavolo = piatto(inf, 71), orlo = (a: number) => { const c = colonna(inf.forma, a); return c[0] + c[1]; };
  const fuori = (x: number, z: number, m = 0.13) => Math.hypot(x, z) > orlo(Math.atan2(z, x)) - m;
  const calamari = tavolo.metti(group, mare.calamari(), 16, { zona: disco(0.8), r: 0.052, alto: 0.006, storto: 0.3, vietato: (x, z) => fuori(x, z, 0.16) });
  const gamberi = mare.gamberoni(), posaG = [{ p: [-0.34, 0.105, -0.16] as V3, r: [0.12, 0.35, 0] as V3 }, { p: [0.08, 0.120, -0.22] as V3, r: [0.1, -1.35, 0.1] as V3 }, { p: [0.42, 0.100, -0.02] as V3, r: [0, -2.5, 0.08] as V3 }];
  const gg = gamberi.map(({ g, m }) => semina(g[0], m, posaG)); gg.forEach((m) => group.add(m)); for (const { p } of posaG) tavolo.presi.push([p[0], p[2], 0.12]);
  const cozze = tavolo.metti(group, await mare.cozze(), 8, { zona: disco(0.80), r: 0.145, alto: 0.050, storto: 0.22, vietato: (x, z) => fuori(x, z, 0.24) });
  const vongole = tavolo.metti(group, await mare.vongole(), 13, { zona: disco(0.84), r: 0.098, alto: 0.046, storto: 0.24, vietato: (x, z) => fuori(x, z, 0.19) });
  await q.pausa();
  // il pesce affumicato si adagia su tutto il resto
  const appoggi = [...calamari, ...gg, ...cozze, ...vongole], letto: THREE.InstancedMesh[] = [], rnd = caso(9);
  group.updateMatrixWorld(true);
  const dove: [number, number, number][] = [[-0.52, 0.02, 0], [-0.18, 0.12, 1], [0.24, 0.16, 0], [0.55, 0.22, 1], [-0.34, 0.42, 1], [0.04, 0.50, 0], [0.38, 0.52, 1], [0.02, -0.10, 1], [-0.62, 0.28, 0], [0.62, -0.06, 0], [-0.02, 0.74, 1]];
  [mare.tonno(), mare.spada()].forEach((p, t) => {
    const l = dove.filter((d) => d[2] === t).map(([x, z]) => { const alti = sopra(appoggi, [[x, z], [x + 0.08, z], [x - 0.08, z], [x, z + 0.07], [x, z - 0.07]]).map((v) => v[1]); return { p: [x, Math.max(0.10, ...alti) - 0.004, z] as V3, r: [(rnd() - 0.5) * 0.35, rnd() * TAU, (rnd() - 0.5) * 0.35] as V3, s: lerp(0.8, 1.12, rnd()) }; });
    p.g.forEach((g, k) => { const li = l.filter((_, i) => i % p.g.length === k); if (li.length) { const m = semina(g, p.m, li); group.add(m); letto.push(m); } });
  });
  await q.pausa();
  // bottarga grattugiata: a manciate, dove cade cade
  group.updateMatrixWorld(true); for (const m of letto) m.computeBoundingSphere();
  const mucchi = dove.map(([x, z]) => [x + (rnd() - 0.5) * 0.1, z + (rnd() - 0.5) * 0.1]), punti = Array.from({ length: q.mappa > 1500 ? 2000 : 900 }, (_, i): [number, number] => { const [x, z] = mucchi[i % mucchi.length], a = rnd() * TAU, d = 0.13 * Math.abs(rnd() + rnd() - 1) * 1.5; return [x + Math.cos(a) * d, z + Math.sin(a) * d]; });
  const grani: { p: V3; r: V3; s: number }[] = [];
  for (let i = 0; i < punti.length; i += 100) { // pochi alla volta: cercare dove si posano tutti insieme fermava la pagina per un secondo
    for (const p of sopra([...letto, ...appoggi], punti.slice(i, i + 100))) grani.push({ p: [p[0], p[1] + 0.002, p[2]], r: [rnd() * 6, rnd() * 6, 0], s: lerp(0.0028, 0.0072, rnd() ** 2) });
    await q.pausa();
  }
  group.add(semina(sasso(3, 0.6, 1), cibo({ roughness: 0.55, luce: 0.12, glsl: "col = mix(C(226., 148., 30.), C(240., 184., 74.), s); ru = .5;" }), grani));
  ombreggia(renderer, inf, group, sotto.contatto);
  await q.pausa();
  // la valva di pane: fuori dorata, dentro mollica
  const on = rumore(83), CERN = -0.62, coste = (a: number) => Math.cos((a - TAU / 4) * 11), alza = (r: number, a: number) => 0.16 * (1 - r ** 2.4) + 0.018 * coste(a) * r * (1 - r ** 6) * Math.max(0, 1 + Math.sin(a)) + on(Math.cos(a) * r * 3, Math.sin(a) * r * 3) * 0.020 * (1 - r ** 4);
  const punto = (a: number, r: number, y: number): V3 => { const R = orlo(a) * 0.985 * r; return [Math.cos(a) * R, y, Math.sin(a) * R - CERN]; };
  const crosta = trama(200, 56, (u, v) => { const a = -u * TAU, r = Math.min(1, 1.02 - v * 1.02 + 0.002), gira = v < 0.10 ? 1 - v / 0.10 : 0; return punto(a, r * (1 - 0.03 * gira * gira), alza(r, a) + 0.052 - 0.050 * gira ** 1.6); }, true);
  const interno = trama(170, 50, (u, v) => { const a = u * TAU, r = Math.min(1, 1.0 - v + 0.002); return punto(a, r * 0.972, alza(r, a) - 0.004 - on(Math.cos(a) * r * 7, Math.sin(a) * r * 7, 4) * 0.012); }, true);
  for (const g of [crosta, interno]) { const uv = g.getAttribute("uv") as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); }
  const mCrosta = cibo({ roughness: 0.7, luce: 0.05, fine: true, glsl: `
    vec2 q = o.xz; float n = fbm(q * 5. + 3.), f = vn(q * 60.), b = bolle(q * 7. + n, .55, 1.4), g = smoothstep(.35, .75, fbm(q * 2.2 + 9.)), bordo = smoothstep(.80, 1., t.y);
    float c = .34 + (n - .5) * .9 + b * .35 + bordo * .35 + (f - .5) * .12; col = mix(C(238., 204., 146.), C(216., 156., 84.), smoothstep(.15, .5, c)); col = mix(col, C(170., 98., 42.), smoothstep(.5, .85, c)); 
    float ne = b * g * 1.1 + bordo * g * .35 + (f - .5) * .2; col = mix(col, C(92., 46., 20.), smoothstep(.45, .8, ne)); col = mix(col, C(30., 18., 12.), smoothstep(.75, 1.1, ne)); col = mix(col, C(250., 238., 214.), smoothstep(.6, .85, fbm(q * 8. + 30.)) * .22);
    h = b * .012 + (n - .5) * .010 + f * .0012; ru = .72;` });
  const mDentro = cibo({ roughness: 0.8, luce: 0.13, fine: true, glsl: `
    vec2 q = o.xz; float n = fbm(q * 3.2), f = fbm(q * 15. + 4.), g = vn(q * 62.) * .6 + vn(q * 118.) * .4, pori = smoothstep(.58, .30, g) * smoothstep(.30, .62, f);
    col = mix(C(252., 234., 176.), C(238., 202., 122.), n * .75 + (f - .5) * .5); col = mix(col, C(214., 166., 88.), pori * .55); col = mix(col, C(255., 246., 214.), smoothstep(.55, .75, f) * .45);
    /* scottature: piccole, a grappoli */
    float zone = smoothstep(.50, .72, fbm(q * 2.6 + 11.)), br = smoothstep(.40, .95, vn(q * 8. + (f - .5) * 2.4) * .7 + f * .3 + (g - .5) * .16) * zone; col = mix(col, C(206., 142., 68.), smoothstep(.02, .40, br) * .85); col = mix(col, C(140., 78., 34.), smoothstep(.34, .74, br) * .85); col = mix(col, C(70., 36., 18.), smoothstep(.70, 1., br) * .7);
    col = mix(col, C(204., 136., 66.), smoothstep(.88, 1., t.y) * .75); h = f * .010 - pori * .0016 + g * .0005; ru = .86;` });
  const valva = new THREE.Group(); for (const [g, m] of [[crosta, mCrosta], [interno, mDentro]] as const) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; valva.add(o); }
  valva.position.set(0, 0.10, CERN); group.add(valva);
  return {
    group, inf, tavolo, valva,
    /** 0 chiusa, 1 spalancata */
    posa(k: number) { const a = passo(0, 1, k); valva.rotation.x = -a * 1.92; valva.position.y = 0.10 + 0.05 * Math.sin(a * Math.PI); },
  };
}

/* ── Al metro: due metà, ognuna col suo gusto ── */
export const GUSTI = ["Margherita", "Terra", "Mare"] as const;
export type Gusto = (typeof GUSTI)[number];
export async function makeMetro(renderer: THREE.WebGLRenderer, q: Qualita) {
  const AS = 2.1, inf = await inforna(renderer, { seme: 53, bordo: [0.15, 0.085], velo: 0.66, sugo: 1, ciuffi: [0, 0], brace: 0.6, giallo: 0.5, asse: AS }, q.mappa * 0.75);
  const T = TAU + 4 * AS, ang = (s: number) => (s / T) * TAU, davanti = ang(TAU / 4 + AS), dietro = ang((TAU * 3) / 4 + 3 * AS), group = new THREE.Group();
  const giri = Math.round(q.giri * 1.5), { fatti: meta, dove, calore } = await pezzi(inf, { ...q, giri }, [[dietro - TAU, davanti], [davanti, dietro]], matMollica()), gusti = new Map<string, THREE.Group>(), piatti = new Map<string, ReturnType<typeof piatto>>();
  const foglie = [1, 2, 3].map(basilico), foglia = (k: number) => ({ g: [foglie[k].g], m: foglie[k].m });
  const roba = { funghi: terra.funghi(), guanciale: terra.guanciale(), peperoncini: terra.peperoncini(), cipolla: terra.cipolla(), olive: terra.olive(), salsiccia: terra.salsiccia(), cozze: await mare.cozze(), vongole: await mare.vongole(), calamari: mare.calamari(), gamberi: mare.gamberoni() };
  // quattro quarti, ognuno condito nei tre modi: si accende quello che serve
  const FINE = AS + 0.72, META = FINE / 2;
  for (const [i, g] of meta.entries()) {
    group.add(g);
    for (const quarto of [0, 1]) for (const [j, nome] of GUSTI.entries()) {
      await q.pausa();
      const x0 = quarto ? META : 0.10, x1 = quarto ? FINE : META, zona = i ? fascia(-x1, -x0, 0.72) : fascia(x0, x1, 0.72), s = new THREE.Group(), t = piatto(inf, 100 + i * 20 + quarto * 10 + j); g.add(s); gusti.set(`${i}${quarto}${nome}`, s); piatti.set(`${i}${quarto}${nome}`, t);
      const m = (p: Parameters<typeof t.metti>[1], n: number, r: number, alto: number, storto = 0.2, sc = 1) => t.metti(s, p, n, { zona, r, alto, storto, s: [sc * 0.95, sc * 1.3], vietato: (x) => Math.abs(x) < r + 0.02 || Math.abs(Math.abs(x) - META) < r * 0.6 });
      if (nome === "Margherita") for (let k = 0; k < 3; k++) m(foglia(k), 3, 0.15, 0.016, 0.12);
      if (nome === "Terra") { m(roba.peperoncini, 6, 0.09, 0.05, 0.35); m(roba.guanciale, 9, 0.10, 0.014, 0.1); m(roba.funghi, 22, 0.06, 0.018, 0.24); m(roba.salsiccia, 30, 0.040, 0.03, 0.5, 0.09); m(roba.olive, 9, 0.045, 0.026, 0.4); m(roba.cipolla, 12, 0.02, 0.03, 0.3); }
      if (nome === "Mare") { m(roba.gamberi, 3, 0.19, 0.055, 0.08); m(roba.cozze, 6, 0.15, 0.05, 0.2); m(roba.vongole, 7, 0.10, 0.046, 0.22); m(roba.calamari, 13, 0.05, 0.006, 0.25); }
    }
  }
  const cotto = ombreggia(renderer, inf, group, dove);
  const o = {
    group, inf, meta, AS, calore,
    /** mezzo metro: i due gusti si dividono la metà che resta */
    gusto(a: Gusto, b: Gusto, intero: boolean) { for (const [k, s] of gusti) { const [i, quarto] = k; s.visible = k.slice(2) === (i === "0" ? b : intero || quarto === "1" ? a : b); } o.condisci(() => 1); const x = meta[0].position.x; meta[0].position.x = 0; cotto(); meta[0].position.x = x; },
    /** la pioggia dei condimenti, punto per punto lungo la pizza: 0 in aria, 1 posati */
    condisci(quando: (x: number) => number) { for (const [k, s] of gusti) if (s.visible) piatti.get(k)!.cala(1, 1.7, quando); },
    /** 0 mezzo metro, 1 un metro: l'altra metà arriva scorrendo */
    posa(k: number) { const v = passo(0, 1, k); meta[0].position.x = (1 - v) * 4.6; meta[0].visible = v > 0.001; group.position.x = (1 - v) * 1.55; },
  };
  o.gusto("Terra", "Mare", true);
  return o;
}
