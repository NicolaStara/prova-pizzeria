# Da confermare con la pizzeria

Il sito non è pubblicato. I dati vengono dalle pagine della pizzeria, lette il 24 dicembre 2026: il [menu digitale](https://www.sulcisfood.online/leclisse/), che Facebook e Instagram indicano come loro sito, la [pagina Facebook](https://www.facebook.com/pizzerialeclisse) e il [profilo Instagram](https://www.instagram.com/pizzerialeclisse/).

## Senza queste risposte non si pubblica

1. **Ordini su WhatsApp.** Oggi gli ordini arrivano quasi solo per telefono. Li vogliono anche su WhatsApp, sul 346 878 6048? Chi risponde, ed entro quanto? Se la risposta è no, si mette `ORDINI_WHATSAPP = false` in `lib/pizzeria.ts`: il sito prepara l'elenco e fa solo telefonare.
2. **Allergeni.** Nelle loro pagine non ci sono: nel menu digitale il campo esiste ma è vuoto per tutte le voci. Il sito dice di segnalare allergie e intolleranze quando si ordina. Serve l'elenco della pizzeria, pizza per pizza.
3. **Surgelati.** Il menu digitale dice solo che i prodotti con l'asterisco possono essere congelati in origine, ma nessuna voce ha l'asterisco, e che le pizze di mare possono contenere ingredienti surgelati. Il sito riporta le stesse frasi. Serve sapere quali sono.
4. **Ragione sociale e partita IVA.** "Pizzeria L'Eclisse di Porceddu Katrin", partita IVA 03532210923, da [Pagine Gialle](https://www.paginegialle.it/iglesias-ci/pizzeria-eclisse-porceddu-katrin) e Pagine Bianche: non sono registri ufficiali. Va controllata sul [servizio dell'Agenzia delle Entrate](https://telematici.agenziaentrate.gov.it/VerificaPIVA/Scegli.do?parameter=verificaPiva), che dice se è attiva e a chi è intestata.
5. **Privacy.** La pizzeria non ha un'informativa pubblicata. Quella in `app/privacy/page.tsx` è scritta sui punti dell'articolo 13 del GDPR: chi risulta titolare deve leggerla e approvarla, soprattutto per quanto tempo si tengono i messaggi.
6. **Indirizzo del sito.** Finché manca, i link per Google e per le condivisioni puntano a un indirizzo finto. Si imposta con `NEXT_PUBLIC_SITE_URL`.

## Già risolto

- **Orari.** Tutti i giorni 17:00-22:00, martedì chiuso, dal menu digitale. Chiusure e aperture straordinarie si scrivono in `ECCEZIONI`, in `lib/orari.ts`: ci sono quelle di Natale 2026 annunciate su Facebook. Vanno aggiunte a ogni nuovo avviso.
- **Menu e prezzi.** 131 pizze, uguali al menu digitale aggiornato il 12 agosto 2026 (lì Frà Diavolo è ripetuta tre volte e Mr. Grace due). Sono corretti solo i refusi nei nomi.
- **Forno a legna.** Confermato, ed è scritto anche nel loro profilo Instagram.
- **Panettoni.** Tornati in vendita il 5 dicembre 2026: tre gusti, su prenotazione. Il prezzo non è pubblicato. Sul sito c'è una riga nelle note del menu.
- **La fotografia del pizzaiolo.** Nell'ultima scena c'è una sua foto vera, messa in rilievo dentro una cornice: lui non è ridisegnato, è ricostruito solo il muro dietro. Uso confermato il 24 dicembre 2026. I file sono in `public/foto/pizzaiolo/`.

## Da decidere insieme

- **Logo.** La scritta e il sole nero sono ridisegnati ispirandosi al loro stile. Se esiste il logo originale in vettoriale, conviene usarlo.
- **Cartone della pizza.** La grafica del coperchio è una proposta, non il loro cartone.
- **Le pizze speciali.** Il menu digitale mette tra le "Pizze Speciali" solo la Nuraghe. Sul sito sono sette, scelte da noi tra quelle con un nome loro o più rappresentative: L'Eclisse, L'Eclisse di Mare, Nuraghe, Conchiglia, Stella del Sulcis, Cuore Sardo, Casareccia. L'elenco è `SPECIALI` in `lib/pizzeria.ts`; nomi, ingredienti e prezzi sono quelli del menu.
- **Ingredienti in scena.** Le pizze 3D seguono il menu e le foto pubbliche. Cosa va in cottura e cosa dopo è un'ipotesi. Di Stella del Sulcis, Cuore Sardo e Casareccia non abbiamo foto riconoscibili: la disposizione è nostra.
- **Nomi nel menu.** "McDonald's", "Nutella" e i personaggi Disney sono marchi registrati: conviene cambiare almeno il primo. Da chiedere anche "Guanciale di pistacchio" nella Pistacchiosa e "Il Vecchio l’Alpe".
