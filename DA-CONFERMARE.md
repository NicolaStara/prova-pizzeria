# Da confermare con la pizzeria

Il sito non è pubblicato. Tutti i dati vengono da fonti pubbliche, lette il 24 dicembre 2026: nessuno è ancora stato confermato dal locale.

## Senza queste risposte non si pubblica

1. **Orari.** Sul sito: tutti i giorni 17:00-22:00, martedì chiuso, come nel menu digitale. Altri siti dicono 18:00-22:00. Servono anche ferie e festivi.
2. **Menu e prezzi.** 131 voci copiate dal [menu digitale](https://www.sulcisfood.online/leclisse/) in `lib/menu.json`. Da ricontrollare: mezzo metro di mare a 29 €, un metro a 34 €, "Guanciale di pistacchio" nella Pistacchiosa, "Il Vecchio l’Alpe".
3. **Allergeni.** Il sito dice solo di segnalare allergie e intolleranze quando si ordina. Per chi vende a distanza le informazioni sugli allergeni devono essere disponibili prima dell'acquisto: serve l'elenco per ogni pizza.
4. **Surgelati.** Il menu parla di prodotti con l'asterisco, ma online non si vede quali siano.
5. **Ordini su WhatsApp.** Il sito prepara il messaggio e lo apre sul 346 878 6048. La pizzeria vuole riceverli così? Chi risponde, ed entro quanto?
6. **Forno a legna.** È scritto nell'apertura e nella descrizione per Google. Va confermato.
7. **Dati legali.** Ragione sociale, partita IVA e contatto per la privacy: vanno a piè di pagina e in `app/privacy/page.tsx`. Il testo sulla privacy va letto e approvato dal titolare.
8. **Indirizzo del sito.** Finché manca il dominio, i link per Google e per le condivisioni puntano a un indirizzo finto. Si imposta con `NEXT_PUBLIC_SITE_URL`.

## Da decidere insieme

- **Logo.** La scritta e il sole nero sono ridisegnati ispirandosi al loro stile. Se esiste il logo originale in vettoriale, conviene usarlo.
- **Cartone della pizza.** La grafica del coperchio è una proposta, non il loro cartone.
- **Ingredienti in scena.** Le pizze 3D seguono il menu e le foto pubbliche. Cosa va in cottura e cosa dopo è un'ipotesi.
- **Nomi di marchi nel menu.** "McDonald's", "Nutella" e i personaggi Disney sono marchi registrati: conviene cambiare almeno il primo.
- **Panettoni e colombe.** Si vedono nelle loro foto ma non nel sito: si vendono ancora?
- **La fotografia del pizzaiolo.** Nell'ultima scena c'è una stampa con una sua foto vera (sorride con il pane in mano), solo ritagliata e ingrandita. Si vede solo in locale: il file sta in `public/privato/`, escluso da git, e si accende con `NEXT_PUBLIC_FOTO_PIZZAIOLO=1` in `.env.development.local`. Prima di metterla online serve il suo consenso scritto, e meglio ancora una foto nuova. Se si pubblica copiando a mano la cartella `out/`, togliere prima `out/privato/`.
