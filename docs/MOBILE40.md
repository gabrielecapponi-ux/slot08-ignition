# Slot 08 · Spirali e officina 40

Release del 3 dicembre 2026, proseguimento della versione principale 39 (`1c0fc20`). Salvataggi della stagione 14, stelle, crediti e scuderie conservati. I record delle geometrie modificate e degli imprevisti hanno una revisione distinta; anche le gare in vetrina distinguono la variante del circuito.

## Nuove piste

Dalla home aprire **6 nuove sfide tecniche**, selezionare la pista e premere **Prepara gara**. Sono disponibili subito per allenarsi e sostituiscono sei tappe mantenendo i rispettivi identificativi della campagna.

| Pista | Elementi |
| --- | --- |
| Salto della Diga | Salto da 1,55 m, gomiti e due tunnel |
| Cavatappi del Faro | Spirale discendente con due giri aggiuntivi, 6 m di dislivello e due tunnel |
| Pozzo delle Serpi | Spirale da 6,4 m, staccata in fondo e risalita a gomiti, tre tunnel |
| Viadotto Spezzato | Salto da 1,8 m, dosso e quattro gomiti |
| Serpentina della Cava | Tre coppie di tornanti, salita/discesa e tre tunnel |
| Galleria delle Strette | Curve a 90°, doppia chicane e quattro tunnel |

Le quote sono metri della simulazione in scala. Le quattro corsie rimangono continue, le spire hanno oltre 1,8 m di luce verticale e gli scambi restano fuori dai tunnel e dalle rampe. Il test esistente attraversa tutte le 100 tappe per tre giri con guida assistita; il probe dedicato completa anche tutte e sei le nuove geometrie con un assetto preparato, senza incidenti. [Dati e metodo](progression40.json).

## Camera e condizioni

Il loop non innesca più il rallenty cinematografico. La camera segue il modello, resta vicina anche a testa in giù e raccorda l'ingresso/uscita dalle gallerie. La gravità conserva il suo effetto: dare poco gas in salita continua a rallentare la vettura. [Diagnosi, confronto e limiti delle misure](LOOPS40.md).

Foglie con sagome e nervature; pozzanghere riflettenti con increspature; olio scuro con iridescenza contenuta; lastre di ghiaccio fratturate. Pioggia orientata nel mondo, spruzzi e anelli a contatto con la pista. Fumo di derapata più denso nello stesso pool di particelle. I fenomeni sono coerenti con il clima; acqua e ghiaccio riducono la tenuta senza aggiungere la resistenza dei detriti solidi. [Implementazione e scene diagnostiche](FX40.md).

I mondi finali usano costa, Alpi e canyon fotografici al posto delle precedenti ambientazioni spaziali. Le sette sorgenti fotografiche e HDR esistenti sono riutilizzate. Il carbonio e la luce mobile della 39 restano attivi. Il meteo automatico segue il bioma: nessuna sabbia sulle Alpi o neve sulla costa; le scelte manuali rimangono libere. Non si aggiungono sonde di riflessione mobili o passaggi di rendering per ogni pozzanghera.

## Officina e progressione

246 radici Blender: 60 ricambi esterni e 31 modelli per ognuno dei sei sistemi meccanici, compreso il pezzo di serie. Ogni livello modifica la geometria. Le famiglie di motore cambiano architettura, con differenze intermedie di avvolgimenti, aperture, terminali e raffreddamento. I componenti esatti sono visibili sul banco e sotto la scocca nell'ispezione; quelli racchiusi dalla carrozzeria restano nascosti durante la gara.

Officina e gara condividono il medesimo kit anche su mobile. Le scelte manuali di cofani, cerchi e ali sono conservate; l'aspetto automatico evolve lungo tutti i 30 livelli. Le nove scocche originali sono conservate. Kit compresso da circa 1,20 MB, 6,93 MiB di buffer geometrici e nessuna nuova texture nel GLB. [Master Blender, atlas e contratti](../assets/workshop40/README.md).

I rivali della campagna sviluppano motore, gomme, freni e sistemi ausiliari col mondo raggiunto e la reputazione salvata; reagiscono meglio e commettono meno errori nelle tappe avanzate. Il loro assetto è fissato prima della partenza e non copia gli acquisti del giocatore. I premi crescono con i mondi. La prova economica verifica che tre vittorie per mondo finanzino un'auto sviluppata; ultimo posto e ricompense ripetute non sottraggono crediti né duplicano il premio di primo completamento.

Nel probe a parità di telaio e pilota automatico, l'assetto del mondo finale percorre il circuito campione in 62,8 s contro 94,0 s dell'auto standard. Sono prove isolate senza traffico o meteo: misurano il valore dei ricambi, non garantiscono un piazzamento umano.

## Verifica browser

Chrome mobile emulato, GPU del computer, profilo Fotografica e risoluzione adattiva. Acquisto motore 20→21, modelli livelli 0/20/30, tre ricambi manuali e successivo ingresso in gara verificati senza errori JavaScript o richieste fallite. [Dati officina e acquisto](workshop40-checks.json) · [Conferma finale dei modelli](workshop40-final-checks.json).

Tre nuove piste avviate dalla home: Pozzo delle Serpi e Salto della Diga in verticale, Galleria delle Strette in orizzontale. Campioni di dieci secondi con otto auto, imprevisti e guida assistita: circa 60 fps sulle prime due, 57,3 sulla terza nella sequenza completa. CPU render media 3,6–4,8 ms. Nella terza si registra un intervallo isolato di 412 ms; ripetendo quella pista in un browser nuovo il campione torna a 60 fps, massimo intervallo 28,1 ms. Il picco non è stato riprodotto nella prova isolata, ma non si dichiara assenza assoluta di scatti. [Sequenza completa](tracks40-checks.json) · [Ripetizione isolata](track68-isolated40.json).

Panoramica e vista dall'alto inquadrano ora il circuito e le sue quote. La nebbia compensa l'altezza della camera per non cancellare la strada dall'alto; durante la transizione la vettura resta visibile. [Prova mediante i comandi UI](overview40-checks.json).

La gara finale completa sul bagnato richiede 374,0 s con auto standard e 255,0 s con un assetto sviluppato, con zero uscite in entrambi i campioni assistiti. Il limite del test viene adeguato alla minore aderenza della pioggia; il gioco non introduce un limite di tempo né altera la fisica. [Confronto completo con otto auto](final-stage40.json).

Le immagini della gara sono screenshot del browser; la posa a testa in giù è una verifica predisposta dopo il benchmark. Le immagini del catalogo sono render Blender. Le prove non certificano la velocità su telefoni fisici e il motore resta raster PBR, senza ray tracing.

![Avvicinamento alla spirale, gara mobile](track40-spiral-approach.png)

![Pioggia sulla nuova pista, gara mobile](track40-rain.png)

![Spirale in discesa, panoramica predisposta dopo il campione cronometrato](track40-spiral-overview.png)

![Verifica predisposta della camera alla sommità del loop](loops40-crown.png)


Il flusso home → garage → anteprima altra auto → gara → pausa → Ultra e il recupero del contesto WebGL passano senza errori JavaScript o richieste fallite. Il cambio corsia rimane sopra l'acceleratore. Il caricamento mostra 0 e 100% reali, blocca i comandi soltanto durante la preparazione e li restituisce alla fine.

Il file autonomo `SLOT08.html` da circa 85,2 MB avvia una gara in movimento da file locale senza richieste HTTP. Il caricamento orizzontale 844×390 conclude anche con CPU rallentata 4× e risorsa principale ritardata. [Verifiche complete](mobile40-checks.json).

![Motore di serie, profilo isolato di collaudo](workshop40-stock.png)

![Motore livello 30, profilo isolato di collaudo](workshop40-level30.png)
