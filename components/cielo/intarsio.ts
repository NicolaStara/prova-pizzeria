import * as THREE from "three";

const MARGINE = 1.06; // la lastra sborda un poco, per far stare l'ultimo numero
/** Il metro intarsiato in oro nel marmo: una tacca ogni centimetro, i numeri ogni dieci. Si accende fin dove arriva la pizza */
export async function makeIntarsio(lungo: number, piccolo: boolean) {
  const W = piccolo ? 2048 : 4096, H = W / 16, z = W / 4096, tela = document.createElement("canvas"), c = tela.getContext("2d")!; tela.width = W; tela.height = H;
  const stile = getComputedStyle(document.body), sans = `620 ${54 * z}px ${stile.getPropertyValue("--testo") || "sans-serif"}`, mano = `400 ${150 * z}px ${stile.getPropertyValue("--corsivo") || "cursive"}`;
  await Promise.all([document.fonts.load(sans), document.fonts.load(mano)]).catch(() => {}); // senza i caratteri si usano quelli di scorta
  c.fillStyle = "#000"; c.fillRect(0, 0, W, H); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "top";
  const X = (i: number) => W / 2 + ((i / 100 - 0.5) * W) / MARGINE;
  c.fillRect(X(0) - 3 * z, 12 * z, X(100) - X(0) + 6 * z, 5 * z);
  for (let i = 0; i <= 100; i++) { const dieci = i % 10 === 0, l = (dieci ? 7 : 4) * z; c.fillRect(X(i) - l / 2, 12 * z, l, (dieci ? 84 : i % 5 ? 32 : 56) * z); if (dieci && i && i < 90) { c.font = sans; c.fillText(String(i), X(i), 112 * z); } }
  c.font = mano; c.textAlign = "right"; c.fillText("1 metro", X(100) - 14 * z, 84 * z); // oltre l'ultima tacca resterebbe spento
  const t = new THREE.CanvasTexture(tela); t.anisotropy = 8;
  const u = { uFin: { value: 0 }, uPunta: { value: 0 } };
  const m = new THREE.MeshStandardMaterial({ color: 0xd9a032, metalness: 0.2, roughness: 0.4, alphaMap: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uFin, uPunta;")
      .replace("#include <emissivemap_fragment>", `{ float x = (vAlphaMapUv.x - .5) * ${MARGINE.toFixed(2)} + .5, acceso = smoothstep(uFin + .004, uFin - .004, x); diffuseColor.rgb *= mix(.10, 1., acceso); totalEmissiveRadiance += vec3(1., .60, .17) * (.012 + .34 * acceso + 2.4 * uPunta * exp(-abs(x - uFin) * 90.)); }`);
  };
  const largo = lungo * MARGINE, mesh = new THREE.Mesh(new THREE.PlaneGeometry(largo, largo / 16).rotateX(-Math.PI / 2), m); mesh.receiveShadow = true;
  return { mesh, u };
}
