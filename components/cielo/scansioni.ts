import type { GLTF } from "three/addons/loaders/GLTFLoader.js";

/** Le forme scansionate, ognuna scaricata una volta sola. Provenienza e licenze: /crediti */
const arrivi = new Map<string, Promise<GLTF>>();
export function scansione(nome: string) {
  if (!arrivi.has(nome)) arrivi.set(nome, import("three/addons/loaders/GLTFLoader.js").then(({ GLTFLoader }) => new GLTFLoader().loadAsync(`/ingredienti/${nome}.glb`)));
  return arrivi.get(nome)!;
}
