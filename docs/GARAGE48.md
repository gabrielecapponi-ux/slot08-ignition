# Camera e resa dell’officina48

La baseline è la47 pubblicata, commit `afb1dd6`. Sono state acquisite72 pose attraverso i pulsanti reali: nove auto, quattro viste,390×844 DPR3 e1440×900 DPR1. Le auto bloccate sono state semplicemente visualizzate, senza acquisti. Chrome sul computer ospite usa WebGL; questa verifica non equivale a una misura su iPhone fisico. Nessun errore JavaScript o richiesta fallita nelle72 catture.

Il riquadro principale dell’auto usa i GLB completi, MeshPhysicalMaterial, luce HDR e NeutralToneMapping. Le miniature e le macro dei ricambi usano invece un rasterizzatore software. Tra46 e47 il codice di camera e illuminazione dell’auto non era cambiato: erano cambiati la palette dell’officina e il colore del fondo. Nei nove modelli baseline non risultano attributi normal mancanti, non finiti o con lunghezza invalida; questo controllo non certifica la qualità delle superfici o delle giunzioni geometriche.

## Difetto riprodotto e correzione

Il pulsante «Fianco» sul telefono nascondeva l’auto dietro la parete. La camera GT si trovava a z1,595m, oltre il muro a1,46m. Il fit matematico dei bordi dell’auto passava comunque: controllare soltanto la proiezione non rilevava l’occlusione reale.

La causa era una focale di38° applicata a tutto il canvas, mentre il riquadro visibile era alto205px su844. Il riquadro aveva così una focale effettiva di circa9,5° e obbligava la camera ad arretrare troppo. Ora38° sono riferiti al riquadro visibile. Si conserva l’auto centrata senza cambiare il layout e senza disattivare il depth test.

L’orbita resta nello spazio libero fra banco, pareti, pavimento e lampade. Nelle posizioni estreme di ispezione o zoom indietro la lente si allarga prima che la camera attraversi l’ambiente. Le quattro viste ordinarie conservano la focale locale38°. Le transizioni tracciano un arco attorno al soggetto: il precedente lerp cartesiano poteva passare attraverso la scocca durante un cambio fronte/retro.

Nella vista inferiore viene ritirato il solo sollevatore, con la sua pedana e gli indicatori: il resto dell’officina mantiene geometria e profondità. Tornando a una vista superiore, il supporto ritorna. I batch condividono le stesse geometrie/materiali già possedute dall’officina; non vengono creati nuovi asset a ogni cambio vista.

## Prove

`tests/showroom48.test.js` usa i nove GLB reali, non un rettangolo inventato:

- 144 combinazioni di auto, viewport e preset verificano la focale locale38° e tutti gli otto angoli del bounding volume.
- 5760 pose con16 angoli,5 elevazioni e zoom0,6/1 verificano inquadratura e limiti fisici della camera.
- 1440 raycast contro le istanze effettive dell’officina controllano l’assenza di oggetti davanti al centro dell’auto, sopra e sotto.
- La transizione fronte/retro a30,60 e120Hz mantiene distanza dal soggetto, inquadratura e risultato finale coerente.

I38 test mirati camera, officina e selezione passano; inoltre il test dedicato alla vita delle risorse dei vetri e le tre regressioni HDR passano. Le72 catture finali con i nuovi modelli48 passano: zero errori JavaScript o richieste fallite, zero occlusioni del centro dell’auto da parte dell’officina, tutti gli otto angoli del corpo nel riquadro. Il profilo salvato resta invariato durante tutte le anteprime. Due prove di accelerazione da900ms, su mobile e desktop, mostrano avanzamento da0,08m a1,099m, velocità2,403m/s e rotazione delle ruote. Sono prove funzionali brevi, non un benchmark né una gara completa.

La vista Sotto nasconde pedana e sollevatore in entrambi i formati. I comandi Sotto/Centra selezionano una sola vista tramite aria-pressed; Centra ripristina Tre quarti. Le immagini finali includono questo stato corretto. [Galleria](qa48-garage/README.md) e [riepilogo numerico prima/dopo](garage48-checks.json).

## Vetri del garage

Il confronto A/B sullo stesso GT48, a390×844 e1440×900, ha mantenuto la carrozzeria e le luci invariate. La variante scelta lega esplicitamente l’HDR condiviso alla copia del materiale del garage, con intensità0,85 e roughness0,14. L’effetto è contenuto: riduce il velo riflesso sui vetri e lascia visibili gli interni. Le strisce luminose della cattura HDR rimangono riflessi reali della sorgente; non sono state eliminate appiattendo le normali.

In Three r180 il precedente envMapIntensity1,22 sul materiale senza envMap veniva sostituito dall’intensità ambiente della scena1,2/1,3. L’associazione esplicita permette di controllare realmente il vetro. Il materiale sorgente e i vetri in gara non cambiano. Il test verifica aggiornamento dell’HDR e della sua rotazione, copia privata e distruzione senza liberare la texture condivisa. Nessuna luce, postproduzione o passaggio GPU aggiuntivo; dettagli in `glass48-checks.json`.

## Anteprima e auto selezionata

Le schede della Scuderia non cambiano più l’auto attiva quando vengono consultate. Il pulsante «Usa in gara» rende la selezione esplicita. Un’auto posseduta mostra il proprio garage salvato; una nuova mostra il colore di fabbrica usato nell’atlante Blender. L’auto attiva conserva sempre vernice e ricambi dell’utente. Il colore di fabbrica viene salvato solo alla prima selezione esplicita di una nuova auto. Le vetture bloccate rimangono soltanto anteprime.

Sei regressioni verificano lettura non mutante, nove pigmenti distinti, personalizzazioni separate, nessun addebito per la selezione, persistenza dopo acquisto e compatibilità con salvataggi precedenti alla46. Un controllo DOM con i veri handler di Workshop e renderer sostitutivo verifica preview, attivazione, cambio vernice, acquisto ala, chiusura e ricaricamento: sei passaggi, zero errori. GPU/WebGL disabilitati per questa prova; evidenza in `preview48-checks.json`.

I riferimenti presenti nel progetto sono render Blender e atlanti del gioco, non fotografie di automobili reali. L’HDR studio proviene dalla cattura CC0 `studio_small_09`, documentata in `assets/lighting/sources.json`.
