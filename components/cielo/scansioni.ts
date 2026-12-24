import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { piccolo } from "./kit";

/** Le forme scansionate, ognuna scaricata una volta sola; sul telefono la serie leggera. Provenienza e licenze: public/licenze.txt */
const arrivi = new Map<string, Promise<GLTF>>();
export function scansione(nome: string) {
  if (!arrivi.has(nome)) arrivi.set(nome, Promise.all([import("three/addons/loaders/GLTFLoader.js"), import("./meshopt.js")]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/ingredienti/${piccolo() ? "tel/" : ""}${nome}.glb`)));
  return arrivi.get(nome)!;
}
