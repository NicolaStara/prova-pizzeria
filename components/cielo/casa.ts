import * as THREE from "three";
import { cibo, pomodorino } from "./cibo";
import { disco, piatto } from "./condire";
import { inforna } from "./forno";
import { TAU, caso } from "./kit";
import * as mare from "./mare";
import { makePizza, ombreggia, type Calore } from "./pizza";
import type { Qualita } from "./pizze";
import * as terra from "./terra";

/** quanto sono lontane dal centro del tagliere, e quanto è grande e spesso lui */
export const GIRO = 1.64, LEGNO = 2.84, ALTO = 0.11;

/** Un tagliere tondo di noce a listelli, con la canaletta: gira sul marmo e porta le pizze davanti */
function makeTagliere(piccolo: boolean) {
  const p = [[0, 0], [LEGNO - 0.05, 0], [LEGNO, 0.03], [LEGNO, ALTO - 0.03], [LEGNO - 0.012, ALTO - 0.010], [LEGNO - 0.035, ALTO], [LEGNO - 0.13, ALTO], [LEGNO - 0.145, ALTO - 0.012], [LEGNO - 0.17, ALTO - 0.018], [LEGNO - 0.195, ALTO - 0.012], [LEGNO - 0.21, ALTO], [0, ALTO]].map(([x, y]) => new THREE.Vector2(x, y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(p, piccolo ? 96 : 180), cibo({ roughness: 0.5, luce: 0.015, fine: true, glsl: `
    float R = length(o.xz), l = o.z / .47 + .5, i = floor(l), b = min(fract(l), 1. - fract(l)) * .47; vec2 q = vec2(o.x * .55 + h21(vec2(i, 3.)) * 40., o.z + h21(vec2(i, 9.)) * 20.);
    float onda = f3(vec2(q.x * .9, q.y * 2.2)), anelli = .5 + .5 * sin((q.y * 5.5 + onda * 5.) * 6.2831853), vicino = smoothstep(.012, .003, fwidth(o.z)), fibra = mix(.5, f3(vec2(q.x * 4., q.y * 46.)), .35 + .65 * vicino), pori = vicino > .01 ? smoothstep(.66, .84, vn(vec2(q.x * 13., q.y * 150.))) * vicino : 0., tono = h21(vec2(i, 21.));
    col = mix(C(78., 45., 26.), C(128., 80., 46.), clamp(anelli * .34 + fibra * .50 + (tono - .5) * .60, 0., 1.)); col = mix(col, C(52., 29., 17.), pori * .45 + smoothstep(.55, .80, onda) * .28);
    float giunta = smoothstep(.0055, .0, b); col = mix(col, C(34., 18., 10.), giunta * .85); float gola = smoothstep(.035, .0, abs(R - ${(LEGNO - 0.17).toFixed(3)})); col *= 1. - gola * .35;
    col = mix(col, C(214., 190., 156.), smoothstep(.56, .82, f3(o.xz * 2.1 + 5.)) * smoothstep(.45, .75, f3(o.xz * 17.)) * .26); /* un velo di farina */
    col = mix(col, C(66., 36., 20.), smoothstep(${(ALTO - 0.02).toFixed(3)}, ${(ALTO - 0.05).toFixed(3)}, o.y) * .4); h = fibra * .0006 - pori * .0006 - giunta * .0030;
    vec2 c = abs(o.xz); float orma = min(length(c - vec2(${GIRO}, 0.)), length(c - vec2(0., ${GIRO}))); col *= mix(1., .16, pow(smoothstep(1.24, .98, orma), 1.6)); /* l'ombra dove poggiano le pizze */ ru = mix(.40, .62, fibra);` }));
  m.castShadow = m.receiveShadow = true; m.renderOrder = 1; /* dopo le pizze: dove lo coprono non si calcola */ return m;
}

/** Le pizze della casa che non hanno una scena tutta per sé, sullo stesso tagliere: L'Eclisse di Mare, Stella del Sulcis, Cuore Sardo, Casareccia */
export async function makeCasa(renderer: THREE.WebGLRenderer, q: Qualita, piccolo: boolean) {
  // la mozzarella è la stessa per tutte: cambia il giro, e quello che c'è sopra
  const inf = await inforna(renderer, { seme: 61, bordo: [0.165, 0.098], velo: 0.80, sugo: 0, ciuffi: [8, 0.13], brace: 0.72, giallo: 0.55, fondo: 0xf0cf92 }, q.mappa);
  const group = new THREE.Group(), tagliere = new THREE.Group(); tagliere.position.z = -GIRO; tagliere.add(makeTagliere(piccolo)); group.add(tagliere);
  const po = pomodorino(), ciliegini = [{ g: [po.buccia], m: po.mBuccia }, { g: [po.taglio], m: po.mTaglio }], gamberi = mare.gamberoni(), molte = piccolo ? 700 : 1700;
  await q.pausa();
  const cozze = await mare.cozze(), vongole = await mare.vongole(), calamari = mare.calamari();
  const raggi = (n: number, o: { d: number; da?: number; giro?: number; r?: number; alto?: number; su?: number; s?: number }) => Array.from({ length: n }, (_, i) => ({ ...o, a: (o.da ?? 0) + (i * 360) / n + Math.sin(i * 12.9 + n) * 4, d: o.d + Math.sin(i * 7.3 + n) * 0.02, giro: (o.giro ?? 0) + Math.sin(i * 5.1 + n) * 6 }));
  const pelle = (g: THREE.Group) => g.children[0].children[0]; // la pizza nuda, su cui cade la bottarga
  /** dove sono i pezzi da indicare con un'etichetta */
  const segni: Record<string, THREE.InstancedMesh[]> = {}, segna = (chi: string, mm: THREE.InstancedMesh[]) => (segni[chi] = mm);
  type Tavolo = ReturnType<typeof piatto>; type Condisci = (t: Tavolo, g: THREE.Group) => void | Promise<void>;
  const RICETTE: Condisci[] = [
    // L'Eclisse di Mare: una corona di scampi e gamberoni attorno alle capesante, come i raggi attorno alla luna
    async (t, g) => {
      segna("scampi", t.disponi(g, mare.scampi(), raggi(4, { d: 0.55, da: 45, giro: 180, r: 0.12, alto: 0.040, su: -0.16, s: 1.02 })));
      for (let i = 0; i < 4; i++) { const a = i * 90; t.presi.push([Math.cos((a + 45) * TAU / 360) * 0.75, Math.sin((a + 45) * TAU / 360) * 0.75, 0.12], [Math.cos((a + 45) * TAU / 360) * 0.36, Math.sin((a + 45) * TAU / 360) * 0.36, 0.09]); }
      segna("capesante", t.disponi(g, mare.capesante(), [{ d: 0.12, a: 80, r: 0.11, alto: 0.004, s: 1.12 }, { d: 0.13, a: 205, r: 0.11, alto: 0.004, s: 1.05 }, { d: 0.13, a: 325, r: 0.11, alto: 0.004, s: 1.1 }]));
      t.disponi(g, gamberi, raggi(4, { d: 0.50, da: 0, giro: 100, r: 0.17, alto: 0.060, s: 0.92 })); await q.pausa();
      t.metti(g, cozze, 8, { zona: disco(0.80, 0.55), r: 0.115, alto: 0.050, storto: 0.22 });
      t.metti(g, vongole, 9, { zona: disco(0.78), r: 0.080, alto: 0.044, storto: 0.24, s: [0.8, 1] }); await q.pausa();
      t.metti(g, calamari, 14, { zona: disco(0.80), r: 0.048, alto: 0.006, storto: 0.3 });
      segna("asparagi", t.metti(g, mare.asparagiDiMare(), 9, { zona: disco(0.72), r: 0.03, alto: 0.036, storto: 0.35, evita: false, s: [0.8, 1.1] }));
    },
    // Stella del Sulcis: cinque gamberoni a stella, le zucchine tra una punta e l'altra
    async (t, g) => {
      const gg = segna("gamberoni", t.disponi(g, gamberi, raggi(5, { d: 0.50, da: 90, giro: 95, r: 0.18, alto: 0.066, s: 1.06 })));
      const zz = segna("zucchine", t.metti(g, terra.zucchine(), 17, { zona: disco(0.78), r: 0.088, alto: 0.014, storto: 0.14 })); await q.pausa();
      const pp = t.metti(g, ciliegini, 8, { zona: disco(0.76), r: 0.078, alto: 0.040, storto: 0.35 });
      const tt = t.metti(g, mare.gamberetti(), 17, { zona: disco(0.76), r: 0.056, alto: 0.008, storto: 0.25, s: [0.95, 1.25] });
      t.metti(g, terra.olive(), 14, { zona: disco(0.78), r: 0.034, alto: 0.026, storto: 0.5 }); await q.pausa();
      g.updateMatrixWorld(true); const rnd = caso(17); t.tieni(g, mare.grattugia([pelle(g), ...gg, ...zz, ...pp, ...tt], Array.from({ length: 12 }, () => disco(0.7)(rnd)), molte, rnd, 0.13, 1.25));
    },
    // Cuore Sardo: i cuori di carciofo a raggiera, il pomodoro in mezzo, e la bottarga che copre tutto
    async (t, g) => {
      const cc = segna("carciofi", t.disponi(g, terra.carciofiAMeta(), [...raggi(8, { d: 0.60, da: 10, giro: 90, r: 0.125, alto: 0.026, su: 0.02, s: 1.06 }), ...raggi(3, { d: 0.22, da: 40, giro: 90, r: 0.13, alto: 0.034, s: 1 })])); await q.pausa();
      const pp = t.metti(g, terra.pomodoro(), 11, { zona: disco(0.76), r: 0.072, alto: 0.024, storto: 0.2, s: [0.66, 0.88] }); await q.pausa();
      g.updateMatrixWorld(true); const rnd = caso(23), gr = mare.grattugia([pelle(g), ...pp, ...cc], Array.from({ length: 22 }, () => disco(0.72)(rnd)), Math.round(molte * 2.6), rnd, 0.17, 1.15); segna("bottarga", [gr.mesh]); t.tieni(g, gr);
    },
    // Casareccia: cardoncelli e salsiccia, il crudo a pieghe sopra
    async (t, g) => {
      segna("crudo", t.disponi(g, terra.crudo(), [[0.46, 70, 60], [0.50, 148, 35], [0.47, 222, 110], [0.52, 296, 75], [0.46, 5, 20], [0.05, 200, 50]].map(([d, a, giro], i) => ({ d, a, giro, r: 0.15, alto: 0.036, s: 1.02 + (i % 3) * 0.06 }))));
      segna("cardoncello", t.metti(g, terra.cardoncelli(), 17, { zona: disco(0.78), r: 0.082, alto: 0.022, storto: 0.24, s: [1, 1.25] })); await q.pausa();
      segna("salsiccia", t.metti(g, terra.salsiccia(), 78, { zona: disco(0.80), r: 0.024, alto: 0.018, storto: 1.2, s: [0.034, 0.074] }));
      t.metti(g, terra.olioPiccante(), 16, { zona: disco(0.74), r: 0.02, alto: 0.006, storto: 0.02, evita: false, s: [0.4, 1.1] });
    },
  ];
  const pizze: { g: THREE.Group; tavolo: Tavolo; calore: Calore }[] = [];
  for (const [j, condisci] of RICETTE.entries()) {
    await q.pausa();
    const g = new THREE.Group(), pz = makePizza(inf, { raggi: Math.round(q.raggi * 0.66), giri: Math.round(q.giri * 0.72) }), tavolo = piatto(inf, 201 + j * 7); g.add(pz.group);
    await q.pausa(); await condisci(tavolo, g); await q.pausa(); ombreggia(renderer, inf, g, pz.contatto);
    const a = (j * TAU) / 4; g.position.set(Math.sin(a) * GIRO, ALTO, Math.cos(a) * GIRO); g.rotation.y = a + [0.2, 0, 1.9, 3.1][j]; tagliere.add(g); pizze.push({ g, tavolo, calore: pz.calore });
  }
  let su = -1;
  return {
    group, inf, tagliere, pizze,
    /** i condimenti della pizza davanti: 0 posati, 1 in aria */
    alza(j: number, k: number, time: number) {
      if (su >= 0 && (su !== j || k <= 0)) { pizze[su].tavolo.alza(0, 0); pizze[su].calore.uPosa.value.y = 9; su = -1; }
      if (k > 0) { su = j; pizze[j].tavolo.alza(k, time); pizze[j].calore.uPosa.value.y = 1.5 - k * 1.4; }
    },
    /** l'etichetta sta sul pezzo più vicino a quel punto, visto con la pizza davanti (x a destra, z verso chi guarda), e lo segue se si alza */
    segno(chi: string, x: number, z: number) {
      const M = new THREE.Matrix4(), P = new THREE.Vector3(), v = new THREE.Vector3(), dove = new THREE.Vector3(), j = pizze.findIndex(({ g }) => segni[chi][0].parent === g), { g } = pizze[j], a = g.rotation.y - (j * TAU) / 4; let d = 9, qui = segni[chi][0], n = 0;
      for (const m of segni[chi]) {
        const f = m.geometry.getAttribute("position"), c = new THREE.Vector3(9, 0, 9); for (let i = 0; i < f.count; i++) if (Math.hypot(f.getX(i), f.getZ(i)) - f.getY(i) / 2 < Math.hypot(c.x, c.z) - c.y / 2) c.fromBufferAttribute(f, i); // sulla superficie, al centro del pezzo
        for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); P.copy(c).applyMatrix4(M); const k = Math.hypot(P.x * Math.cos(a) + P.z * Math.sin(a) - x, P.z * Math.cos(a) - P.x * Math.sin(a) - z); if (k < d) { d = k; qui = m; n = i; dove.copy(c); } }
      }
      return () => { qui.getMatrixAt(n, M); return g.localToWorld(v.copy(dove).applyMatrix4(M)); };
    },
  };
}
