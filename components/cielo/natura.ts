import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { scansione } from "./scansioni";

/* ── Natura morta ──
   Ingredienti veri, scansionati, posati sulla pietra attorno alle pizze e lungo la strada tra una scena e l'altra.
   Provenienza e licenze: public/licenze.txt */

type Cosa = "aglio" | "spicchio" | "cipolla" | "cozza" | "datterino" | "fungo" | "gambero" | "limone" | "patata" | "peperoncino" | "valva" | "vongola" | "carciofo" | "ciotola" | "tagliere";
/** lunghezza vera del lato più lungo; 1 = 16 cm */
const MISURA: Record<Cosa, number> = { aglio: 0.40, spicchio: 0.40, cipolla: 0.50, cozza: 0.40, datterino: 0.32, fungo: 0.34, gambero: 0.80, limone: 0.50, patata: 0.50, peperoncino: 0.58, valva: 0.38, vongola: 0.29, carciofo: 0.66, ciotola: 1.35, tagliere: 2.5 };
/** cosa, x, z rispetto alla scena, giro, come è coricata (attorno a x e a z), quanto più grande, su che altezza poggia */
type Posto = [Cosa, number, number, number?, number?, number?, number?, number?];
const G = Math.PI / 180;
/** Attorno alla scena n: a gruppi, e mai dietro ai testi */
const ATTORNO: Posto[][] = [
  [["datterino", 1.42, 0.95, 40, 0, 96], ["datterino", 1.66, 0.62, -30, 0, 82], ["datterino", 1.3, 0.6, 150, 0, 92], ["aglio", 1.05, 1.72, 20], ["fungo", -1.35, 1.55, 60, 12, 100], ["fungo", -1.05, 1.85, -20], ["spicchio", 1.55, -1.15, 130]],
  [["ciotola", 1.25, -2.3, 30], ["datterino", 1.05, -2.3, 20, 0, 90, 1, 0.16], ["datterino", 1.35, -2.15, 100, 0, 84, 1, 0.16], ["datterino", 1.4, -2.5, 200, 0, 95, 1, 0.17], ["datterino", 1.2, -2.35, 310, 20, 60, 1, 0.36], ["aglio", 0.2, -2.6, 50]],
  [["datterino", 3.0, 0.9, 10, 0, 92], ["datterino", 2.8, 0.42, 80, 0, 98], ["datterino", 3.3, 0.95, 200, 0, 88], ["aglio", 2.95, -1.5, 0], ["spicchio", 3.3, -1.15, 200]],
  [["fungo", -1.7, -0.95, 30], ["fungo", -1.42, -1.25, 110, 8, 98], ["fungo", -1.95, -1.2, 200], ["aglio", 0.45, -2.0, 10], ["spicchio", 0.85, -1.85, 60], ["peperoncino", -1.62, 1.0, 65], ["peperoncino", -1.4, 1.25, 40, 15, 0], ["peperoncino", 1.5, -1.35, -40, 20, 0]],
  [["cipolla", 1.7, -1.0, 20], ["cipolla", 1.35, -1.4, 100, 30, 0], ["patata", -0.9, -1.9, 40], ["patata", -0.5, -2.05, 110, 20, 0], ["carciofo", 1.85, 0.45, 10, 0, 98], ["carciofo", 0.2, -2.3, 60], ["fungo", 1.5, 1.05, 0, 0, 100], ["fungo", 1.88, 0.98, 70]],
  [["limone", -1.25, -1.65, 30], ["limone", -0.85, -1.9, 110], ["cozza", -1.55, 0.95, 20, 90, 20], ["cozza", -1.3, 1.2, 75, 86, 0], ["valva", -1.85, 0.5, 70, 6, 0], ["vongola", -1.7, -0.6, 200, 82, 0], ["vongola", -1.9, -0.35, 80, 76, 0], ["valva", 0.35, 1.6, -30, 4, 0], ["vongola", 0.7, 1.5, 10, 78, 0], ["gambero", -1.9, -1.35, 30, 90, 0]],
  [["cozza", 0.55, 1.62, 20, 90, 20], ["vongola", 0.98, 1.85, 200, 82, 0], ["limone", 2.35, 1.0, 30], ["limone", 2.75, 0.62, 120], ["carciofo", 1.75, 1.5, 10, 0, 98], ["fungo", -3.4, -1.6, 30], ["fungo", -3.15, -2.2, 110, 8, 98], ["aglio", 3.25, -2.3, 10], ["peperoncino", 3.2, -0.2, 65]],
  [["datterino", -3.3, 1.9, 20, 0, 92], ["datterino", -3.05, 2.15, 100, 0, 96], ["datterino", -2.85, 1.9, 220, 0, 88], ["fungo", -3.6, -0.95, 40], ["fungo", -3.75, -0.6, 100, 0, 100], ["fungo", -3.95, -1.0, 210], ["cipolla", 0.35, 1.95, 30], ["peperoncino", -1.4, 1.85, 20], ["peperoncino", -0.96, 2.14, -40, 25, 0], ["aglio", -0.35, -2.02], ["spicchio", 0.05, -2.27, 80], ["limone", 1.15, -2.02, 60], ["limone", 1.5, -2.27, 150], ["cozza", 2.1, -1.92, 40, 88, 10], ["cozza", 2.4, -2.17, 95, 86, 0], ["valva", 1.7, 1.95, 120, 5, 0], ["vongola", 2.1, 2.1, 0, 76, 0], ["vongola", 2.35, 1.85, 70, 78, 0], ["gambero", 3.0, -2.02, 20, 90, 0]],
  [["datterino", -1.7, 1.15, 40, 0, 92], ["datterino", -1.5, 1.45, -30, 0, 96], ["datterino", -1.4, 1.1, 120, 0, 90], ["aglio", -1.8, 0.15, 0], ["spicchio", -1.75, -0.25, 120]],
];
/** Lungo la strada dalla scena n alla successiva: x a partire dal punto di mezzo */
const STRADA: Posto[][] = [
  [], [["datterino", -1.55, 1.1, 30, 0, 94], ["datterino", -1.25, 1.35, 110, 0, 88], ["datterino", -1.2, 1.0, 200, 0, 96], ["datterino", -1.5, 1.45, 260, 0, 92], ["spicchio", -0.85, 0.75, 40], ["aglio", -0.8, 1.25, 150]],
  [["tagliere", 0, 0.3, -18, 0, 0, 0.85], ["fungo", -0.45, 0.25, 20, 0, 0, 1, 0.185], ["fungo", -0.15, 0.5, 80, 0, 100, 1, 0.185], ["fungo", -0.6, 0.55, 140, 10, 98, 1, 0.185], ["peperoncino", 0.4, 0.2, 30, 0, 0, 1, 0.185], ["peperoncino", 0.55, 0.58, -50, 30, 0, 1, 0.185], ["aglio", 0.2, -0.75, 10], ["spicchio", -1.15, -0.45, 60], ["fungo", 1.35, 0.65, 0]],
  [["cipolla", -0.32, 1.25, 0], ["cipolla", 0.12, 0.95, 90], ["patata", 0, 1.72, 60], ["patata", 0.42, 1.35, 140, 20, 0], ["carciofo", 0.74, 0.8, 30, 0, 96], ["carciofo", -0.55, 0.8, 0]],
  [["carciofo", -1.5, 0.3, 80, 0, 97], ["limone", -0.35, 0.55, 20], ["limone", 0, 0.2, 100], ["limone", 0.1, 0.75, 200], ["vongola", 0.5, 0.95, 0, 78, 0], ["vongola", 0.75, 0.68, 110, 74, 0], ["cozza", 0.8, 0.3, 60, 88, 0], ["cozza", 1.15, 0.5, 120, 86, 0], ["valva", 1.2, 0.95, 30, 5, 0]],
  [["vongola", -1.3, 0.55, 20, 76, 0], ["valva", -0.95, 1.15, 140, 5, 0], ["cozza", -1.55, 1.1, 60, 88, 0], ["gambero", -0.8, -1.6, 20, 90, 0],
    ["limone", 0.10, 0.10, 30], ["limone", 0.42, -0.22, 150], ["cozza", 0.62, 0.36, 40, 88, 0], ["cozza", 0.95, 0.12, 130, 86, 0], ["vongola", 0.30, 0.62, 10, 76, 0], ["vongola", -0.12, 0.55, 100, 78, 0], ["carciofo", 1.05, 0.85, 40, 0, 96]],
  [["vongola", 0.7, -1.55, 20, 76, 0], ["valva", 0.95, -1.95, 140, 5, 0], ["cozza", 0.4, -1.95, 60, 88, 0], ["limone", 1.4, -1.55, 60], ["datterino", 1.8, -1.35, 0, 0, 94], ["datterino", 2.02, -1.68, 80, 0, 90], ["datterino", 2.18, -1.32, 170, 0, 96], ["fungo", 2.45, -1.95, 40], ["fungo", 2.7, -1.68, 100, 0, 100],
    ["cipolla", 0.05, 0.02, 20], ["aglio", 0.46, 0.22, 60], ["spicchio", 0.24, 0.62, 20], ["spicchio", 0.62, 0.58, 130], ["datterino", -0.28, 0.42, 30, 0, 94], ["datterino", -0.12, 0.66, 120, 0, 90], ["peperoncino", 0.95, 0.42, -40]],
  [], [],
];

export function makeNatura(posti: [number, number, number][], piccolo: boolean) {
  const group = new THREE.Group(), attorno = posti.map(() => new THREE.Group()), strada = posti.map(() => new THREE.Group()), arrivi = new Map<Cosa, (o: THREE.Object3D) => void>();
  group.add(...attorno, ...strada); const attesa: [Cosa, THREE.Group][] = [];
  const metti = (g: THREE.Group, lista: Posto[], cx: number, cz: number) => { for (const [chi, x, z, ry = 0, rx = 0, rz = 0, s = 1, su = 0] of lista) { const o = new THREE.Group(); o.userData.su = su; o.position.set(cx + x, 0, cz + z); o.rotation.set(rx * G, ry * G, rz * G, "YXZ"); o.scale.setScalar(MISURA[chi] * s); g.add(o); attesa.push([chi, o]); } };
  posti.forEach(([x, , z], n) => { metti(attorno[n], piccolo && !n ? ATTORNO[n].filter((o) => o[2] < 0) : ATTORNO[n], x, z); /* in apertura, da telefono, davanti alla pizza c'è il testo */ if (posti[n + 1]) metti(strada[n], STRADA[n], (x + posti[n + 1][0]) / 2, z); });
  const P = new THREE.Vector3(), M = new THREE.Matrix4(), pelli: [THREE.MeshStandardMaterial, THREE.Color][] = []; let luce = 1;
  const schiara = () => { for (const [m, c] of pelli) m.color.copy(c).multiplyScalar(luce); };
  return {
    group,
    /** carica ciò che serve alla scena n; ogni forma arriva una volta e si ripete */
    async carica(n: number, pronto: (o: THREE.Object3D) => Promise<unknown>) {
      const servono = new Set(attesa.filter(([, o]) => o.parent === attorno[n] || o.parent === strada[n]).map(([c]) => c)); if (!servono.size) return;
      await Promise.all([...servono].map(async (chi) => {
        if (arrivi.has(chi)) return; arrivi.set(chi, () => {});
        let f: GLTF; try { f = await scansione(chi); } catch { return; } // manca un ingrediente: il bancone resta com'è
        f.scene.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; o.castShadow = o.receiveShadow = true; const m = o.material = (o.material as THREE.MeshStandardMaterial).clone(); /* sua: la stessa forma può stare anche su una pizza */ pelli.push([m, m.color.clone()]); m.metalness = 0; m.side = THREE.FrontSide; if (chi === "valva") m.side = THREE.DoubleSide;
          m.roughness = { datterino: 0.22, peperoncino: 0.2, limone: 0.42, cozza: 0.25, valva: 0.3, gambero: 0.35, cipolla: 0.38 }[chi as string] ?? 0.62; if (m.map) m.map.anisotropy = piccolo ? 2 : 4; }); schiara();
        await pronto(f.scene);
        for (const [c, o] of attesa) if (c === chi) { o.add(f.scene.clone()); o.updateMatrixWorld(true); // posa: il punto più basso tocca la pietra
          let giu = 9; o.traverse((x) => { if (!(x instanceof THREE.Mesh)) return; const p = x.geometry.getAttribute("position"); M.copy(x.matrixWorld); for (let i = 0; i < p.count; i += 3) giu = Math.min(giu, P.fromBufferAttribute(p, i).applyMatrix4(M).y); }); o.position.y += o.userData.su - giu - 0.006; }
      }));
    },
    /** quanta luce: durante l’eclissi sono al buio anche loro */
    mostra(i: number, cammina: boolean, forza: number) { if (forza !== luce) { luce = forza; schiara(); } attorno.forEach((g, n) => { g.visible = n === i || (cammina && n === i + 1); }); strada.forEach((g, n) => { g.visible = n === i || n === i - 1; }); },
  };
}
