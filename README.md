# Pizzeria L’Eclisse

Sito della Pizzeria L’Eclisse di Iglesias: un racconto in 3D guidato dallo scorrimento, il menu con i prezzi e l'ordine da mandare su WhatsApp.

**Non è ancora pubblicato.** Prima vanno chiuse le domande in [DA-CONFERMARE.md](DA-CONFERMARE.md).

## Avvio

```bash
bun install
bun run dev      # http://localhost:3001
bun run build    # scrive il sito pronto in out/
```

Per pubblicare serve l'indirizzo definitivo:

```bash
NEXT_PUBLIC_SITE_URL=https://indirizzo-del-sito.it bun run build
```

`out/` contiene solo file statici. Le intestazioni di sicurezza sono in `public/_headers`, nel formato di Cloudflare Pages.

## Dove si cambia cosa

| Cosa | File |
|---|---|
| Indirizzo, telefoni, link | `lib/pizzeria.ts` |
| Pizze, prezzi, aggiunte | `lib/menu.json` |
| Orari e giorno di chiusura | `lib/orari.ts`, i testi in `app/page.tsx` e `components/sito/Stato.tsx` |
| Ferie e aperture straordinarie | `ECCEZIONI` in `lib/orari.ts` |
| Ordini su WhatsApp sì o no | `ORDINI_WHATSAPP` in `lib/pizzeria.ts` |
| Testi delle scene | `app/page.tsx` |
| Colori e pulsanti | `app/globals.css` |
| Impaginazione | `app/home.css` |
| Licenze dei modelli (CC BY chiede di citare gli autori) | `public/licenze.txt`, collegato dalla pagina privacy |

## Come funziona la scena

Un solo mondo Three.js resta acceso per tutta la pagina: un bancone di marmo con le nove scene in fila e la camera che ci cammina accanto. Lo scorrimento decide il punto del racconto.

- `components/sito/Cielo.tsx` collega la pagina alla scena
- `components/cielo/mondo.ts` tiene camera, luci e ordine di costruzione
- `components/cielo/atti/` contiene le scene, una per file o per gruppo
- `components/cielo/pizze.ts`, `terra.ts`, `mare.ts` fanno pizze e condimenti
- `public/ingredienti/` contiene gli ingredienti scansionati (CC0 e CC-BY); in `tel/` c'è la serie più leggera per il telefono

Se il computer fatica cala la risoluzione, non la scena. Senza 3D o senza JavaScript la pagina mostra le fotografie in `public/foto/`: se una scena cambia molto, vanno rifatte. Il menu del telefono usa `public/foto/bancone.webp`, un'immagine del bancone visto dall'alto fatta con gli stessi modelli.

`archivio/forno-nero` è il sito precedente, tenuto solo come copia.
