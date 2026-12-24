import Aggiungi from "@/components/sito/Aggiungi";
import Casa from "@/components/sito/Casa";
import Cielo from "@/components/sito/Cielo";
import Conto from "@/components/sito/Conto";
import { Facebook, Instagram, Strada, Telefono, Whatsapp } from "@/components/sito/Icone";
import Menu from "@/components/sito/Menu";
import Metro from "@/components/sito/Metro";
import Premi from "@/components/sito/Premi";
import Stato from "@/components/sito/Stato";
import Testata from "@/components/sito/Testata";
import { ECCEZIONI } from "@/lib/orari";
import { LOCALE, ORDINI_WHATSAPP, SITO, pizza } from "@/lib/pizzeria";
import Link from "next/link";
import type { ReactNode } from "react";
import "./home.css";

const ingredienti = (nome: string) => pizza(nome).ingredienti.split(", ");
/** Un atto della scena: a chi legge il testo, alla pizza il riquadro libero */
function Atto({ n, id, lato = "", children }: { n: number; id: string; lato?: string; children: ReactNode }) {
  return (
    <section id={id} data-atto={n} className={`atto a${n} ${lato}`}>
      <div className="pagina">
        {/* la stessa scena in fotografia, per chi non ha il 3D: nascosta non si scarica */}
        <picture className="foto"><source media="(max-width: 820px), (max-aspect-ratio: 4/5)" srcSet={`/foto/${n}-tel.webp`} /><img src={`/foto/${n}.webp`} alt="" loading="lazy" decoding="async" width={1600} height={1000} /></picture>
        <div className="campo">{!n && <picture><img className="attesa" src="/foto/eclissi.webp" alt="" width={900} height={900} fetchPriority="high" /></picture>}</div><div className={n ? "testo" : "testo on"}>{children}</div>
      </div>
    </section>
  );
}
/** La scheda del locale per i motori di ricerca: solo dati pubblici */
const SCHEDA = {
  "@context": "https://schema.org", "@type": "Restaurant", "@id": `${SITO}/#locale`, name: LOCALE.nome, url: SITO, image: `${SITO}/opengraph-image.jpg`, servesCuisine: "Pizza", currenciesAccepted: "EUR",
  telephone: LOCALE.fissoTel, hasMenu: `${SITO}/#menu`, sameAs: [LOCALE.facebook, LOCALE.instagram], legalName: LOCALE.ragione, vatID: LOCALE.piva, hasMap: LOCALE.mappa,
  address: { "@type": "PostalAddress", streetAddress: LOCALE.via, postalCode: LOCALE.cap, addressLocality: LOCALE.citta, addressRegion: LOCALE.prov, addressCountry: "IT" },
  openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "17:00", closes: "22:00" },
  specialOpeningHoursSpecification: Object.entries(ECCEZIONI).map(([g, si]) => ({ "@type": "OpeningHoursSpecification", validFrom: g, validThrough: g, opens: si ? "17:00" : "00:00", closes: si ? "22:00" : "00:00" })),
};

export default function Home() {
  const ecl = pizza("L’Eclisse"), nur = pizza("Nuraghe, 5 strati sovrapposti"), con = pizza("Conchiglia"), buf = pizza("Bufalina");
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SCHEDA) }} />
      <a className="salta" href="#menu">Vai al menu</a>
      <Cielo />
      <Testata />
      <main>
        <Atto n={0} id="inizio">
          <h1><span className="corsivo marchio">L’eclisse</span><span className="sr">. </span><span className="sotto"><span>Pizza d’asporto, cotta nel forno a legna.</span> <span>A Iglesias, in via Vivaldi.</span></span></h1>
          <div className="azioni"><a className="btn" href="#menu"><span>Guarda il menu</span></a><a className="btn vuoto-b" href={`tel:${LOCALE.fissoTel}`}><Telefono /><span>{LOCALE.fisso}</span></a></div>
          <Stato />
          <Premi azione="Rifai l’eclissi" />
        </Atto>
        <Atto n={1} id="impasto">
          <h2>Tutto comincia da una palla di pasta</h2>
          <p>Farina sul banco, le mani al centro, e si apre verso il bordo.</p>
          <Premi azione="Stendi la pasta" />
        </Atto>
        <Atto n={2} id="forno">
          <h2>Quattro cose sopra, poi il fuoco</h2>
          <p>Sugo, bufala e ciliegino entrano nel forno a legna. Il basilico va dopo la cottura. È&nbsp;la&nbsp;<b>Bufalina</b>.</p>
          <div className="azioni"><Aggiungi p={buf} /><Premi azione="Alza la fiamma" /></div>
        </Atto>
        <Atto n={3} id="eclisse" lato="destra">
          <h2 className="corsivo nome">L’Eclisse</h2>
          <p>Porta il nome del locale. Il bordo è ripieno di crema di funghi; sopra ci sono {ingredienti("L’Eclisse").slice(2, 7).join(", ").toLowerCase()}.</p>
          <div className="azioni"><Aggiungi p={ecl} /><Premi azione="Tira la fetta" /></div>
        </Atto>
        <Atto n={4} id="nuraghe">
          <h2 className="corsivo nome">Nuraghe</h2>
          <p>Cinque dischi di pasta impilati, ognuno col suo ripieno. In cima pancetta, e la scamorza che cola.</p>
          <div className="azioni"><Aggiungi p={nur} /><Premi azione="Smontalo" /></div>
          <p className="piccolo">Trascina di lato per girarci intorno.</p>
        </Atto>
        <Atto n={5} id="conchiglia" lato="destra">
          <h2 className="corsivo nome">Conchiglia</h2>
          <p>Il pane si apre come una valva. Dentro c’è il mare: insalata di mare, gamberoni, tonno e spada affumicati, bottarga.</p>
          <div className="azioni"><Aggiungi p={con} /><Premi azione="Chiudila" /></div>
        </Atto>
        <Atto n={6} id="casa">
          <Casa />
        </Atto>
        <Atto n={7} id="metro">
          <h2>Per una tavolata, si va al metro</h2>
          <Metro />
        </Atto>
        <Menu />
        <Atto n={8} id="stasera">
          <h2 className="corsivo nome">Stasera pizza?</h2>
          <Stato />
          <div className="numeri">
            <a href={`tel:${LOCALE.fissoTel}`}><Telefono size={22} /><span>{LOCALE.fisso}</span></a>
            {ORDINI_WHATSAPP ? <a href={`https://wa.me/${LOCALE.wa}`} target="_blank" rel="noopener noreferrer"><Whatsapp size={22} /><span>{LOCALE.cell}</span></a> : <a href={`tel:${LOCALE.cellTel}`}><Telefono size={22} /><span>{LOCALE.cell}</span></a>}
          </div>
          <p>{LOCALE.via}, {LOCALE.cap} {LOCALE.citta}<br />Dalle 17:00 alle 22:00. Martedì chiuso.<br />Solo asporto: ordini, passi, ritiri.</p>
          <div className="azioni"><a className="btn" href={LOCALE.mappa} target="_blank" rel="noopener noreferrer"><Strada /><span>Portami lì</span></a><Premi azione="Chiudi il cartone" /></div>
        </Atto>
      </main>
      <footer className="piede"><p>{LOCALE.ragione}, {LOCALE.via}, {LOCALE.citta} ({LOCALE.prov}). P.&nbsp;IVA&nbsp;{LOCALE.piva}</p><nav aria-label="Pagine legali"><a href={LOCALE.facebook} target="_blank" rel="noopener noreferrer"><Facebook size={16} /> Facebook</a><a href={LOCALE.instagram} target="_blank" rel="noopener noreferrer"><Instagram size={16} /> Instagram</a><Link href="/privacy">Privacy</Link></nav></footer>
      <Conto />
    </>
  );
}
