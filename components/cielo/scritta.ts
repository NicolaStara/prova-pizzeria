import * as THREE from "three";

/** Il corsivo del marchio, dipinto su una tela trasparente: lo stesso carattere della pagina */
export async function scritta(testo: string, o: { colore: string; alto: number; px?: number; luce?: number; font?: string }) {
  const fam = o.font ?? (getComputedStyle(document.documentElement).getPropertyValue("--corsivo").trim() || "cursive"), px = o.px ?? 220, cv = document.createElement("canvas"), c = cv.getContext("2d")!;
  await document.fonts.load(`${px}px ${fam}`, testo).catch(() => {});
  c.font = `${px}px ${fam}`;
  const w = Math.ceil(c.measureText(testo).width + px * 0.5), h = Math.ceil(px * 1.5);
  cv.width = w; cv.height = h;
  c.font = `${px}px ${fam}`; c.fillStyle = o.colore; c.textBaseline = "middle"; c.fillText(testo, px * 0.25, h * 0.52);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }); if (o.luce) m.color.setScalar(o.luce);
  return new THREE.Mesh(new THREE.PlaneGeometry((o.alto * w) / h, o.alto), m);
}
