# SLOT08 61.0.0 — fisica, particelle e mondi vivi

Sei progetti liberi entrano nel gioco. Le licenze originali sono accanto a ogni libreria in `vendor/`; Recast e Material Maker servono solo a preparare i file e non vengono scaricati da chi gioca.

| Progetto | Che cosa fa qui |
| --- | --- |
| [Jolt Physics](https://github.com/jrouwe/JoltPhysics.js) (MIT) | Muri di casse sulla pista e cataste nelle curve crollano davvero (`src/physics/solid61.js`). |
| [Effekseer](https://github.com/effekseer/EffekseerForWebGL) (MIT) | Scudo, scossa, onda e fuochi d'artificio della vittoria (`src/render/effekseer61.js`, `show61.js`). Gli effetti partono dagli esempi CC0 del progetto. |
| [Material Maker](https://github.com/RodZill4/material-maker) (MIT) | Superfici di legno e metallo delle casse (`assets/effects61`). |
| [FastNoiseLite](https://github.com/Auburn/FastNoiseLite) (MIT) | Colline e dune irregolari al posto delle onde regolari (`src/track/landscape.js`), uguali per ruote, oggetti e vista. |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) (MIT) | Le nove auto da computer pesano il 43% in meno, stessa forma pezzo per pezzo (`scripts/art/meshopt61.mjs`, `tests/mesh61.test.js`). Cameretta e giardino per telefono nascono ora dal modello completo invece che da una nuova cottura dei colori: spariscono le chiazze sugli oggetti (`scripts/art/mobile61.mjs`). Sui mondi e sui ricambi non dava vantaggi o spezzava i pezzi: lì restano gli originali. |
| [Recast & Detour](https://github.com/recastnavigation/recastnavigation) (zlib) | 180 percorsi per gli animali su 80 circuiti, attorno a pista, box e oggetti (`scripts/nav61.cpp`, `nav61.mjs`, `assets/nav61`). |

## Gara
- **Muri da sfondare**: una corsia è chiusa dalle casse. Col turbo o con lo scudo si passa e si guadagna energia; senza si perde velocità. La regola è la stessa per i rivali. Nella prima gara della carriera non ci sono.
- Fiamme del turbo ridisegnate, pile vere in tutti i mondi, ombra sotto ogni oggetto con la sua vera impronta.
- Jolt muove solo ciò che si vede: posizioni, tempi e risultati della gara restano calcolati come prima.

## Mondi
- Ricci, granchi e topolini a molla camminano a bordo pista, si fermano e ripartono. Le zampe seguono i metri percorsi.

## Finale
- Fuochi d'artificio dentro l'inquadratura; punti e strada verso il boss leggibili, tutto in una schermata anche sul telefono.

## Garage
- 48 fotografie da studio per i sette livelli di motore, magnete, freno, contatti, rapporti e fondo e per le sei gomme (`assets/parts61`). Sull'auto resta montato il pezzo 3D, che fa anche da riserva se la foto non arriva. Le foto sono generate e possono differire nei dettagli dal pezzo montato.

## Limiti
- Mai provata su un iPhone vero. Senza WebAssembly il gioco usa un volo semplificato delle casse e i vecchi effetti.

## Seconda passata: gioco e finitura

Nata da un esame di otto gare vere fotografate sul telefono (852×393, gas a impulsi).

- **Acrobazie scorrevoli.** Giri, avvitamenti, salite ripide e salti hanno una guida magnetica (`LOOP_GUIDE61`): trascina chi dà gas, dimentica un rilascio breve, lascia cadere chi si arrende. Su 80 piste con gas al 65%: da 2.436 a circa 410 secondi sotto 1 m/s, da 236 a circa 40 uscite. Il gas pieno resta più veloce.
- **Più sorpassi.** `src/track/gates61.js` aggiunge scambi nei tratti dritti, piani e liberi. Prima alcune piste ne avevano uno solo per giro. Tracciati e lunghezze non cambiano.
- **Rivali leggibili.** Chi segue il giocatore resta a circa 1,25 m: minaccia senza coprire l'auto.
- **Telecamera.** Nelle acrobazie segue in metri veri (prima si allontanava fino al doppio); i tubi davanti all'obiettivo si assottigliano; le cadute dai giri si vedono di lato.
- **Scritte in gara.** Sul telefono orizzontale gli avvisi sono una striscia sotto il tempo e le voci dei rivali non coprono più giro e posizione.
- **Bordo pista.** Delineatori, tabelle di frenata 100/50, frecce e bordo a strisce dei salti, cartelli di pericolo, blocchi di legno verniciato (`src/render/posts61.js`).
- **Mondi da telefono.** I sei mondi 59 sono ridotti dal modello completo, oggetto per oggetto (`scripts/art/mobile59.mjs`): niente superfici strappate. Totale per scena sempre sotto 190.000 triangoli.
- **Blackout.** Ora spegne davvero anche i mondi fotografici.
- **Schermata Gara.** Si apre sul panorama del mondo con il suo capitano.
- **Fluidità.** La fisica delle casse si ferma quando tutto dorme. Con il processore rallentato 4 volte (gara 22, 852×393, Mac occupato da altri programmi) la 61 sta a circa 36 fps, la 60 a circa 43: i 50 fissi non sono garantiti su telefoni lenti.
