# Cinque nuovi ambienti · asset45

Il mondo viene caricato prima degli shader e della partenza attraverso `createPlaygroundWorld(track,{compact,onProgress})`. Restituisce `{root,groundHeight,update,destroy}`; ogni richiesta possiede le proprie geometrie e finiture. I caricamenti superati possono essere distrutti senza cancellare risorse del mondo seguente. La quota del terreno proviene da `createLandscape`, condivisa con fisica e camera.

## Ambienti e fonti

- **Cameretta Turbo** (`playroom`): stanza originale costruita in Blender. Luce di finestra, pavimento a listoni con fibre, letto, scaffale e giocattoli. I giocattoli vicini alla pista sono veri modelli tridimensionali.
- **Giardino Segreto** (`garden`): fondale fotografico CC0 già presente, [Autumn Meadow](https://polyhaven.com/a/autumn_meadow), con vasi, annaffiatoi, panca a doghe e fiori Blender.
- **Marea Sprint** (`seaside`): fotografia CC0 già presente, [Fish Hoek Beach](https://polyhaven.com/a/fish_hoek_beach), più barca con scafo curvo, salvagente con corda, conchiglie e legno spiaggiato.
- **Orbita08** (`orbital`): scena Blender originale, regolite con rilievi e crateri, massi erosi, rover, pannelli fotovoltaici, habitat e antenna. Il pianeta è una superficie procedurale con fasce perturbate, nubi e bordo atmosferico; non è una fotografia astronomica.
- **Abissi di Vetro** (`underwater`): scena Blender originale con volume d'acqua finito, assorbimento selettivo, sole, sabbia increspata e reef in gruppi. La gara rimane asciutta nell'osservatorio in acrilico; tre vetrine-acquario consentono di vedere coralli e reperti vicino alla pista, mentre i pesci liberi stanno all'esterno.

Le fotografie conservano orientamento/esposizione della pipeline37; provenienza e hash sono in `assets/biomes/location-sources.json`. Non sono state scaricate nuove fotografie. Le altre tre ambientazioni sono render, non foto: nessun master viene ottenuto ingrandendo un'immagine più piccola.

## Blender e consegna

`blender/playground45_assets.py` genera 22 oggetti originali, esporta GLB e reimporta l'esportazione. Il file editabile è `assets/environments45/props-master.blend`. 22 root ritrovati, pigmenti per vertice mantenuti; 44.456 triangoli unici, 1.819.044 byte GLB e 409.372 byte gzip. Tre finiture condivise (opaca, verniciata, metallica) evitano una moltiplicazione dei materiali. Le proprietà dimensionali di ogni oggetto sono in `props-manifest.json`.

`blender/playground45_panorama.py -- <tema> 4096 [METAL]` produce realmente un fotogramma equirettangolare 4096×2048. La cameretta è stata renderizzata su CPU; spazio e sott'acqua su Metal dopo verifica delle anteprime e del dispositivo. Scene editabili separate conservano luci e shader. `scripts/art/package-environments45.py` produce copie 2048×1024 per mobile e card 640×360 attraverso una proiezione prospettica, conservando il master 4K. Richiede Python con NumPy/Pillow. Manifest di consegna: `panorama-manifest.json`.

## Budget e ciclo di vita

Il percorso mobile usa 18 oggetti, selezionati prioritariamente vicino alla pista. I primi tre sono collocati vicino all'inizio e alle prime curve; seguono punti distribuiti lungo il giro. Ingombri e quota vengono controllati contro tutte le carreggiate, comprese biforcazioni e ponti. Sono istanze dei medesimi buffer, con una sola passata aggiuntiva per ombre morbide di contatto 32×32. Le uniche trasformazioni aggiornate durante la corsa sono i pochi pesci, sospesi quando non si corre o quando si richiede movimento ridotto.

| Ambiente | Triangoli dei props mobile | Mesh/draw group della scenografia sulle piste 45 |
|---|---:|---:|
|Cameretta|36.320|21|
|Giardino|46.332|19|
|Mare|12.864|19|
|Orbita|70.628|18|
|Abissi|22.592|27|

Il conteggio include terreno, due gallerie, ombre e, per Abissi, cupola e vetrine. I materiali trasparenti a doppia faccia possono richiedere più di una passata: il benchmark runtime verifica il costo effettivo. I buffer unici degli oggetti/terreno nel test sono sotto 0,5 MiB per mondo, oltre agli indici. Texture panorama mobile 8 MiB RGBA, terreno 512², 1 MiB e ombra 4 KiB; l'illuminazione HDR è condivisa dalla pipeline principale. Il GLB compatto e quello normale sono alternative per supportare anche i browser senza DecompressionStream.

La galleria ha la stessa sezione della pista fisica: imposta a 0,59 m, raggio verticale 0,65 m e larghezza aggiornata all'extraWidth. Cameretta usa copertura di cartone rivestito, giardino una serra, mare un sottopasso, orbita un condotto della base, Abissi acrilico. Coperture e costole si nascondono nelle viste dall'alto, conservando il tunnel nella camera di guida.

Il terreno prosegue oltre il perimetro centrale con un anello a densità ridotta: 640 vertici e 1.024 triangoli, una sola draw aggiuntiva e gli stessi UV metrici, materiali e quota del campo condiviso. La griglia centrale resta invariata. Il test copre i quattro angoli del frustum in vista panoramica e zenitale su quattro rapporti schermo per tutti i mondi. Nel mondo mare la superficie d’acqua inizia oltre l’area centrale; la costa irregolare impedisce sia il taglio rettangolare sia la sovrapposizione con la sabbia vicina alla pista.

## Controlli

`tests/playground45-assets.test.js` carica il GLB reale per tutti i mondi: modelli presenti, pigmenti, trasformazioni finite, strada libera, quote terreno confrontate in cinque punti, osservatorio asciutto con fauna esterna/vetrine sigillate, limiti geometrici e rilascio unico di geometrie/materiali/texture anche con destroy ripetuto. Sette test passati. Le misure sulle cinque piste finali sono in `docs/playground45-mobile-budget.json`. La verifica browser e il benchmark sono coordinati separatamente dal render Blender per evitare contesa GPU.

Dopo la correzione perimetrale, verifica browser dedicata: cinque panoramiche 390×844 DPR 3 e Giardino 844×390, nessun errore JS/shader o HTTP. Le sei immagini sono state ispezionate: nessun bordo del terreno o nadir fotografico ingrandito. Evidenza: `playground45-perimeter.webp` e `playground45-perimeter-checks.json`. Chrome con emulazione touch, non hardware iPhone/Safari.
