# Fleet48: scocche pulite, cerchi lavorati e livree aderenti

I nove GLB attivi sono stati ricostruiti con Blender5.2.1 mantenendo gli ID0–8, `CAR_GT`, il passo e la carreggiata. Non sono soltanto nuove immagini del menu: gli stessi modelli sono caricati dalla gara e dall’officina; le copie mobili mantengono gli stessi gruppi sostituibili.

## Difetti trovati e corretti

L’audit della46 ha individuato216 triangoli coincidenti nei raggi delle ruote di GT, LM, Endurance e Hypercar, e8 facce degeneri nei modelli LM/Hyper. I raggi biforcati erano due solidi che si sovrapponevano. Ora ogni raggio è un unico contorno concavo, con piccolo smusso lavorato. L’audit dei nove GLB48 rileva zero triangoli coincidenti e zero facce degeneri.

La prima prova sul GT precedente trovava401 campioni di scocca dentro il profilo della gomma. I passaruota ora hanno aperture reali e ritorni interni, con liner nero anulare esterno al pneumatico. Una verifica su quattro campioni baricentrici per triangolo, per tutte e nove le scocche finali, trova zero punti nella gomma; la tolleranza è0,3mm nella scala del profilo sorgente. Non è un certificato di manifold di ogni accessorio: è un controllo mirato alla compenetrazione visibile riscontrata.

Il raggio delle ruote passa da circa33,2 a26mm e il centro scende da33 a26mm. Il passo rimane187mm e la carreggiata150mm. La scocca scende7mm; tetti, montanti, vetri, specchietti e archi vengono riprofilati insieme. Le quote sono esposte negli extras del root e misurate dall’adattatore dei ricambi, senza cambiare la fisica di marcia o i salvataggi. I cerchi mantengono barile scuro, facce delle razze in lega satinata, mozzi e bulloni; le pinze sono arretrate rispetto alle razze.

Sono state eliminate le lastre di vernice/livrea46, la seconda famiglia di fari sovrapposti, le luci ausiliarie sui moderni e le lenti sovradimensionate. I moderni hanno un’unica cornice/lente, mentre Berlinetta e Targa mantengono proiettori circolari e Rally una sola batteria da quattro fari. Specchietti e sostegni sono più piccoli. GT ha ala e sostegni abbassati; LM perde la seconda traversa, Endurance mantiene il collo di cigno, Targa resta realmente aperta e Hypercar ha contrafforti raccordati alla cabina. Non sono state uniformate le nove silhouette.

I vetri esportati hanno normali finite e unitarie, senza salti fra vertici coincidenti su tutti i modelli. Riflessi forti nel garage sono stati verificati separatamente dall’integrazione: non sono stati nascosti aumentando arbitrariamente la rugosità della geometria.

## Livree e materiali

La grafica viene proiettata sui triangoli reali di scocca e tetto da `src/render/race-livery.js`. È spostata solo0,1mm lungo la normale, senza piastre rettangolari rigide. Il tetto aperto della Targa non viene coperto da triangoli. Numeri, wordmark di squadra e marchi richiesti dall’utente usano un unico atlante2048×1024 condiviso; la stampa Michelin sulle gomme segue il fianco curvo. Provenienza e limiti dei marchi sono in `LIVERIES48.md`. Non vengono incorporate nove copie della texture nei GLB.

`blender/fleet48_livery.py` importa esattamente posizioni, normali, UV e colori esportati dal medesimo helper. Le anteprime Blender, i master modificabili e i216 fotogrammi precalcolati usano quindi la stessa grafica della gara. Il gate browser ha verificato l’orientamento di cofano, numero sul tetto e scritte laterali; il generatore non riproduce l’errore specchiato del primo campione.

La vernice conserva pigmento vivido, metalness0, roughness0,24, clearcoat0,95 e clearcoat roughness0,09, senza emissione. I riflessi sono fisici, non strisce bianche dipinte nel colore. Le immagini del catalogo sono render, non fotografie di modelli commerciali. Il riferimento dimensionale pubblico consultato è l’album ufficiale [Slot.it Porsche962C](https://slot.it/wp-content/uploads/2019/06/CA34a_Porsche_962C-85-album_LD.pdf); nessuna mesh o foto del documento è inclusa negli asset. I modelli mantengono il proprio design originale e non riproducono una licenza automobilistica.

## Budget e compatibilità

Le geometrie complete restano tra42.178 e55.118 triangoli per auto. Il totale scende da442.784 a425.680 triangoli, prima dell’overlay di livrea. Le copie mobili conservano il58% di scocca/cabina/ali e il50% dei profili di gomma e cerchi: il vecchio10% sui dettagli delle ruote rendeva i cerchi troppo angolosi e scuri. Questo costo è deliberato:14.413–17.599 triangoli per auto, meno del40% di ciascun master, limite assoluto18.000. Tutte le nove copie compresse occupano2.578.583byte, sotto2,5MiB; stima dei buffer geometrici unici4.699.320byte. Il confronto per auto è in `fleet48-budget-comparison.json`. L’atlante condiviso richiede circa8MiB RGBA prima dei mipmap, indipendentemente dal numero delle auto.

I ricambi continuano a sostituire i gruppi stock; non vengono montati sopra una seconda copia degli stessi componenti. `ASSEMBLY48.md` documenta i279 casi di clearance delle pinze e88 rotazioni di ruote/ricambi controllati dalla verifica di integrazione. Le geometrie complete e mobili sono caricate e reimportate realmente. Le misure di asset non equivalgono a una promessa di FPS su telefoni: QA e benchmark del renderer sono separati.

## Fonti riproducibili e verifiche

- `blender/fleet48.py`: nove scocche e master, con contratti dei gruppi conservati.
- `blender/fleet48_mobile.py`: semplificazione, controllo bounds e reimport di tutti i GLB mobili.
- `blender/fleet48_masters.py`: decal runtime incluse nei master modificabili con atlante impacchettato.
- `blender/fleet48_preview.py` e `scripts/art/package-fleet48.py`: catalogo trasparente e promozione dopo verifica hash.
- `blender/fleet48_turntable.py`:24 angoli per auto,216 viste Cycles Metal,24 campioni, supersampling1,25, alfa e pigmento separabili dal gloss nel fallback2D; scala fisica0,45m per cella.
- `scripts/art/audit-fleet48.mjs` e `audit-tyre-clearance48.mjs`: audit geometrici ripetibili sugli asset correnti.
- `blender/loading48_scenes.py`: tre scene loader già esistenti, rigenerate con i GLB48 e lo stesso atlante; non un nuovo hero.

I master e i manifest46 restano disponibili come fonti storiche. I manifest48 contengono hash di GLB, decal e atlante; gli hash sono calcolati dagli asset renderizzati, mai aggiornati per dichiarare nuove immagini a fronte di file vecchi. I test verificano silhouette senza colore, differenze tra tutte le auto, fedeltà delle copie mobili, facce duplicate, compenetrazioni, normali, pivot, numero/aderenza delle livree e tutte le sorgenti delle216 viste.

Convalida locale finale:11/11 test mirati fleet/geometria/motion e1/1 test loader superati. I tre loader960×540 occupano145.120byte complessivi, con hash verificati delle geometrie, delle decal, dell’atlante e dei generatori. Il catalogo è266.362byte; tutti i216 fotogrammi hanno almeno2pixel di margine attorno alla silhouette.

Nessuna prova diretta su un iPhone fisico è stata eseguita da questa lavorazione. La verifica browser desktop/mobile simulata e i limiti relativi a Safari sono documentati dal QA dell’integrazione.
