import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Crediti", description: "Da dove vengono i modelli 3D degli ingredienti.", alternates: { canonical: "/crediti" } };

const SK = "https://sketchfab.com/3d-models/none-", BY = ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/deed.it"], ZERO = ["CC0", "https://creativecommons.org/publicdomain/zero/1.0/deed.it"];
/** cosa si vede nel sito, titolo originale, autore, indirizzo, licenza */
const MODELLI: [string, string, string, string, string[]][] = [
  ["Pomodorini", "Cherry Tomato", "Moshe Caine", `${SK}01e9b3bcc92545f1a2fd713c11cbc4c9`, BY],
  ["Aglio", "Garlic", "Moshe Caine", `${SK}233ab4b716ef4d14a03148f50868a01b`, BY],
  ["Aglio aperto", "Garlic", "mjk", `${SK}4faddcf2b8df434dbd159d30e69d2983`, BY],
  ["Cipolla", "Onion 3D Scan", "Arkify 3D", `${SK}b0400e7df7134b8ca46d9db6a7522a83`, BY],
  ["Peperoncino", "Red Fresno Pepper 3D Scan", "Arkify 3D", `${SK}a19916a62ebb40d08d2f2c7cb279de1b`, BY],
  ["Fungo", "Mushroom (Photogrammetry)", "Meshfinder", `${SK}299a471769584830b5bb14cf879a16fb`, BY],
  ["Carciofo", "Artichoke", "seanhepburn", `${SK}d458f41feaf647c7aa113af170919140`, BY],
  ["Limone", "Lemon", "Dan-Levi Tømta", `${SK}90f3ef440b4740818957fd5f4b44abd7`, BY],
  ["Patata", "Potato", "xtremederpie", `${SK}2923d2d399c84b2399aad9b558c39a96`, BY],
  ["Cozza chiusa", "Mussel Shell (polished)", "RISD Nature Lab", `${SK}4b5815cf0cbc421d99f0b1a9c03e047b`, BY],
  ["Cozza aperta", "Blue Mussel Shell - Mytilus edulis", "scotdiver", `${SK}9e5d8d32a838428e9e9cf35f25fa0ba4`, BY],
  ["Vongola", "Clam", "RISD Nature Lab", `${SK}4609274f15004b9e8fa877439d68af59`, BY],
  ["Gambero", "Alaskan Pink Shrimp, P. eous", "ffish.asia / floraZia.com", `${SK}371bf54b6d2c40229ec45bca7feb3db6`, ZERO],
  ["Tagliere", "Wooden Cutting Board", "Poly Haven", "https://polyhaven.com/a/wooden_cutting_board", ZERO],
  ["Ciotola", "Wooden Bowl 01", "Poly Haven", "https://polyhaven.com/a/wooden_bowl_01", ZERO],
  ["Marmo", "Marble 023", "ambientCG", "https://ambientcg.com/view?id=Marble023", ZERO],
];

export default function Crediti() {
  return (
    <main className="foglio-testo">
      <h1>Crediti</h1>
      <p>Le pizze, il forno e il cartone sono modellati apposta per questo sito. Gli ingredienti sparsi sul bancone, le conchiglie e il marmo partono invece da scansioni 3D di altri autori, alleggerite e adattate: li ringraziamo qui.</p>
      <ul className="crediti">
        {MODELLI.map(([cosa, titolo, autore, url, [lic, legge]]) => <li key={url}><b>{cosa}</b><span><a href={url} target="_blank" rel="noopener noreferrer">{titolo}</a>, {autore}</span><a href={legge} target="_blank" rel="noopener noreferrer license">{lic}</a></li>)}
      </ul>
      <Link className="btn" href="/">Torna al sito</Link>
    </main>
  );
}
