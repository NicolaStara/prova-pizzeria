import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { LUCE, type Atto, type Qualita } from "../atto";
import { makeVapore } from "../banco";
import { cibo } from "../cibo";
import { lerp, passo } from "../kit";
import { melanzaneDi } from "../pizze";
import { scritta } from "../scritta";

const L = 2.34, S = 0.034, H = 0.27; // lato del cartone, spessore, altezza dei fianchi

/** Il cartone: carta grezza con le fibre, il bordo ondulato, e l'eclissi stampata in blu */
function makeCartone(nome: THREE.Mesh) {
  const carta = (stampa: boolean) => cibo({ roughness: 0.86, luce: 0.05, glsl: `
    vec2 q = o.xz + o.y * vec2(.7, .4); float f = fbm(q * vec2(3., 60.)) * .5 + fbm(q * vec2(70., 6.)) * .5, onda = sin(o.x * 190.) * .5 + .5, n = fbm(q * 2.2 + s);
    col = mix(C(200., 158., 110.), C(170., 126., 80.), f * .8 + (n - .5) * .5); col *= .95 + .07 * onda; col = mix(col, C(120., 78., 42.), smoothstep(.72, .80, vn(q * 130.)) * .25);
    ${stampa ? `{ vec2 p = o.xz - vec2(0., ${(L / 2 - 0.2).toFixed(3)}); float r = length(p) / .46, a = atan(p.y, p.x); /* disco pieno e raggi a pennellata */
      float raggi = fbm(vec2(cos(a), sin(a)) * 7. + 3.), lungo = 1.12 + pow(raggi, 2.2) * 1.5, ink = max(smoothstep(1.008, .992, r), smoothstep(1.045, 1.065, r) * smoothstep(lungo, lungo - .30, r) * smoothstep(.34, .52, vn(vec2(a * 34., r * 1.4)) * .7 + vn(vec2(a * 80., r)) * .3));
      ink *= .90 + .10 * f; col = mix(col, C(26., 32., 62.), ink * .94); }` : ""}
    h = onda * .0012 + f * .0016; ru = .84;` });
  const onda = cibo({ roughness: 0.9, luce: 0.03, glsl: `
    float a = (o.x + o.z) * 118., y = t.y, w = abs(y - .5 - .30 * sin(a)), pelle1 = max(smoothstep(.16, .08, y), smoothstep(.84, .92, y));
    col = mix(C(74., 46., 24.), C(204., 156., 102.), max(pelle1, smoothstep(.17, .07, w))); ru = .9;` });
  const liscia = carta(false), stampata = carta(true), g = new THREE.Group();
  /** Pannelli fusi in due pezzi, la carta e i bordi: misure, l'asse su cui è sottile (lì davanti c'è la carta, sugli altri lati si vede l'onda), posto */
  type Pannello = [number, number, number, "x" | "y" | "z", number, number, number];
  const fondi = (lista: Pannello[], faccia: THREE.Material, dove: THREE.Group) => {
    const pezzi: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
    for (const [w, h, d, sottile, x, y, z] of lista) {
      const b = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
      ["x", "x", "y", "y", "z", "z"].forEach((k, i) => { const f = new THREE.BufferGeometry(); for (const n of ["position", "normal", "uv"]) { const a = b.getAttribute(n), q = a.itemSize; f.setAttribute(n, new THREE.BufferAttribute((a.array as Float32Array).slice(i * 6 * q, (i + 1) * 6 * q), q)); } pezzi[k === sottile ? 0 : 1].push(f); });
    }
    [faccia, onda].forEach((m, i) => { const o = new THREE.Mesh(mergeGeometries(pezzi[i]), m); o.castShadow = o.receiveShadow = true; dove.add(o); });
  };
  const vassoio = new THREE.Group(), coperchio = new THREE.Group(), met = L / 2;
  fondi([[L, S, L, "y", 0, S / 2, 0], [S, H, L, "x", -met, H / 2, 0], [S, H, L, "x", met, H / 2, 0], [L, H, S, "z", 0, H / 2, met], [L, H, S, "z", 0, H / 2, -met]], liscia, vassoio);
  // il coperchio gira sullo spigolo dietro; le alette scendono dentro i fianchi
  fondi([[L + 0.03, S, L + 0.03, "y", 0, 0, met]], stampata, coperchio);
  fondi([[S * 0.8, H * 0.72, L * 0.94, "x", -met + 0.05, -H * 0.36, met], [S * 0.8, H * 0.72, L * 0.94, "x", met - 0.05, -H * 0.36, met], [L * 0.94, H * 0.72, S * 0.8, "z", 0, -H * 0.36, L - 0.05]], liscia, coperchio);
  coperchio.position.set(0, H + S / 2, -met);
  for (const v of [1, -1]) { const n = nome.clone(); n.rotation.set(v > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0); n.position.set(0, v * (S / 2 + 0.002), met + 0.62 * 1); coperchio.add(n); }
  g.add(vassoio, coperchio);
  return { group: g, coperchio };
}

/** Una fotografia vera del pizzaiolo, stampata su carta e appoggiata ai cartoni. Non ritoccata. C'è solo se NEXT_PUBLIC_FOTO_PIZZAIOLO=1: prima serve il suo consenso */
async function makeStampa() {
  const img = await new THREE.ImageLoader().loadAsync("/privato/pizzaiolo.webp"), orlo = 44, cv = document.createElement("canvas"), c = cv.getContext("2d")!;
  cv.width = img.width + orlo * 2; cv.height = img.height + orlo * 2; c.fillStyle = "#f4efe6"; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(img, orlo, orlo);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const alto = 1.34, g = new THREE.PlaneGeometry((alto * cv.width) / cv.height, alto, 10, 14).translate(0, alto / 2, 0), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * (p.getX(i) / 0.57) ** 2 + 0.03 * Math.sin((p.getY(i) / alto) * Math.PI)); g.computeVertexNormals(); // la carta non è mai piatta
  const carta = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.16 })), base = new THREE.Group(); carta.castShadow = carta.receiveShadow = true; carta.rotation.x = -0.30; base.add(carta);
  return base;
}
const STAMPA = process.env.NEXT_PUBLIC_FOTO_PIZZAIOLO === "1";

/** 7 · Stasera: il cartone aperto sul bancone, la pizza che fuma */
export async function stasera(q: Qualita): Promise<Atto> {
  const group = new THREE.Group(), madre = await melanzaneDi(q.renderer, q);
  const nome = await scritta("L’eclisse", { colore: "#1a203e", alto: 0.62, px: 300, luce: 1 }), scatola = makeCartone(nome);
  await q.pausa();
  const pizza = madre.group.clone(true); pizza.children.forEach((f, i) => { const d = madre.fette[i]?.dir; f.position.set((d?.x ?? 0) * 0.012, 0, (d?.y ?? 0) * 0.012); }); pizza.traverse((o) => { if (o.name === "taglio") o.visible = false; }); pizza.position.y = S + 0.002; pizza.rotation.y = 0.5;
  scatola.group.add(pizza); group.add(scatola.group);
  // altri cartoni pronti, chiusi e impilati
  for (const [x, z, r, y] of [[2.55, -1.75, -0.32, 0], [2.48, -1.82, -0.18, H + S], [2.6, -1.78, -0.42, (H + S) * 2]] as const) { const c = scatola.group.clone(true); c.remove(c.children[2]); c.children[1].rotation.x = 0; c.position.set(x, y, z); c.rotation.y = r; group.add(c); }
  if (STAMPA) { const s = await makeStampa(); s.position.set(1.93, 0.004, -0.3); s.rotation.y = -0.34; group.add(s); }
  await q.pausa();
  const vap = makeVapore(2.3, 2.2); vap.mesh.position.set(0, 0.16, 0.15); group.add(vap.mesh);
  return {
    group, inf: madre.inf, apertura: 0.03,
    luce: { ...LUCE, chiave: [0xffdfae, 6.2, 58, 34], contro: [0xfff0dc, 1.2, -26, 40], ombra: 3.4 },
    banco: { lume: (k) => [0.45, lerp(-80, -30, k), 1.35, 1], farina: 0.12, pezzo: [0, 0, 0.35, 1.2, 0.27] },
    vista: (k, stretto) => ({ az: lerp(-26, -8, k), el: lerp(17, 30, k), t: [STAMPA ? 0.62 : 0, stretto ? 0.92 : lerp(1.1, 1.02, k), -0.1], w: STAMPA ? 3.9 : stretto ? 3.1 : 3.5, h: stretto ? lerp(3.5, 3.3, k) : lerp(4.1, 3.95, k) }),
    update({ time, p, fermo }) {
      const chiuso = passo(0, 0.85, p); scatola.coperchio.rotation.x = -lerp(1.92, 0, chiuso); // si tiene premuto: il cartone si chiude ed è pronta da portare via
      vap.u.uT.value = fermo ? 3 : time; vap.u.uA.value = 0.55 * (1 - chiuso);
    },
  };
}
