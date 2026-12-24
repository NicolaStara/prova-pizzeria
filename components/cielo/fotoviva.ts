import * as THREE from "three";

/** Una fotografia vera con la sua profondità: sfondo, figura e mani stanno su tre piani dentro una cornice di cartone, ognuno col suo rilievo.
 *  I livelli li prepara `livelli.py` (cartella privata della scansione) da una sola foto: la figura non è ridisegnata, di suo c'è solo il muro nascosto dietro. */
const PX = 0.0040, LARGA = 314, ALTA = 320; // quanto è grande un pixel della foto nella scena; misure dei livelli
const FINESTRA = [12, 302, -2, 298] as const; // la parte di foto che si vede: sinistra, destra, sopra, sotto
const FONDO = 0.30, ORLO = 0.075, SOTTO = 0.155; // la cornice: profondità, bordo, e bordo basso più alto come in una Polaroid

export async function makeFotoViva() {
  const l = new THREE.TextureLoader(), via = "/foto/pizzaiolo/", colore = async (n: string) => { const t = await l.loadAsync(`${via}${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const [sfondo, figura, mani, img] = await Promise.all([colore("sfondo"), colore("figura"), colore("mani"), new THREE.ImageLoader().loadAsync(`${via}rilievo.webp`)]);
  const c = new OffscreenCanvas(LARGA, ALTA).getContext("2d")!; c.drawImage(img, 0, 0, LARGA, ALTA); const px = c.getImageData(0, 0, LARGA, ALTA).data;
  const g = new THREE.Group(), [x0, x1, y0, y1] = FINESTRA, w = (x1 - x0) * PX, h = (y1 - y0) * PX, cx = (x0 + x1) / 2;
  const foto = (map: THREE.Texture, taglio: number) => new THREE.MeshStandardMaterial({ map, roughness: 0.62, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.40, transparent: taglio > 0, alphaTest: taglio });
  /** un livello della foto, spinto avanti dove la foto è più vicina */
  const livello = (map: THREE.Texture, canale: number, taglio: number, ordine: number) => {
    const geo = new THREE.PlaneGeometry(LARGA * PX, ALTA * PX, 157, 160), p = geo.getAttribute("position"), uv = geo.getAttribute("uv");
    for (let i = 0; i < p.count; i++) { const a = Math.min(LARGA - 1, Math.round(uv.getX(i) * (LARGA - 1))), b = Math.min(ALTA - 1, Math.round((1 - uv.getY(i)) * (ALTA - 1))); p.setZ(i, -0.23 + 0.34 * (px[(b * LARGA + a) * 4 + canale] / 255)); }
    // la luce legge un rilievo più dolce di quello vero: le ombre sul viso sono già nella foto
    const n = geo.clone().scale(1, 1, 0.35); n.computeVertexNormals(); geo.setAttribute("normal", n.getAttribute("normal"));
    geo.translate((LARGA / 2 - cx) * PX, SOTTO + (y1 - ALTA / 2) * PX, 0);
    const m = new THREE.Mesh(geo, foto(map, taglio)); m.renderOrder = ordine; m.castShadow = m.receiveShadow = true; g.add(m);
  };
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(w + ORLO, ALTA * PX * 1.09).translate(0, SOTTO + (y1 - ALTA / 2) * PX, -FONDO + 0.01), foto(sfondo, 0)); muro.receiveShadow = true; g.add(muro);
  livello(figura, 0, 0.25, 1); livello(mani, 1, 0.25, 2);
  // la cornice: passe-partout di carta spessa, e dietro una scatola di cartone (sotto è aperta: lì finisce la foto)
  const rett = <T extends THREE.Path>(s: T, a: number, b: number, x: number, y: number) => { s.moveTo(-a / 2 + x, y); s.lineTo(a / 2 + x, y); s.lineTo(a / 2 + x, y + b); s.lineTo(-a / 2 + x, y + b); s.closePath(); return s; };
  const W = w + ORLO * 2, H = h + ORLO + SOTTO, s = rett(new THREE.Shape(), W, H, 0, 0); s.holes.push(rett(new THREE.Path(), w, h, 0, SOTTO));
  const carta = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0xfff1da, roughness: 0.8, emissive: 0xffe6c0, emissiveIntensity: 0.12 }));
  const kraft = new THREE.MeshStandardMaterial({ color: 0xb0824f, roughness: 0.88 }), lati = [[0.03, H, W / 2 - 0.015, H / 2], [0.03, H, -W / 2 + 0.015, H / 2], [W, 0.03, 0, H - 0.015]].map(([a, b, x, y]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, FONDO), kraft); m.position.set(x, y, -FONDO / 2); return m; });
  const dietro = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.02), kraft); dietro.position.set(0, H / 2, -FONDO - 0.01);
  for (const m of [carta, dietro, ...lati]) { m.castShadow = m.receiveShadow = true; g.add(m); }
  const base = new THREE.Group(); g.rotation.x = -0.13; g.position.y = 0.04; base.add(g);
  return base;
}
