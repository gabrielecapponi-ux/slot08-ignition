# Ambienti 49 — piano e contratto

Otto eventi laterali conservano identità e record indipendenti. I tre nuovi sono **Neon Arcade** (sala giochi con cabinati e portale flipper), **Paddock GP** (box, tribuna e ponte di cronometraggio), **Isola del Galeone** (scafo, alberatura, banchina e passaggio nel porto). La distinzione è affidata ad architetture tridimensionali lungo la pista, non soltanto a una tinta del fondale.

`track.landmarks` contiene descrizioni `{kind,start,end}` ancorate all’ascissa reale. I tratti coperti sono presenti anche in `track.tunnels`; la camera e la pioggia continuano quindi a usare lo stesso volume. Nessun landmark viene posizionato su uno scambio, salto o loop. La larghezza interna usa `.65 + track.extraWidth`; le strutture rimangono fuori dalla carreggiata effettiva.

Cameretta e Orbita ricevono rispettivamente un ponte di libri e un hangar con razzo. Marea Sprint mantiene il salto e aggiunge una discesa in un tubo acrilico asciutto: la strada attraversa il livello dell’acqua entro una galleria chiusa con piano inferiore, pareti, volta e nervature. La superficie dell’acqua rimane esterna alla camera d’aria. Il fondale marino scende sotto la strada, senza terreno che attraversa la carreggiata.

Le geometrie ripetute sono istanziate per forma/materiale. Non sono previste nuove luci dinamiche, trasmissione fisica, riflessi a schermo intero o aggiornamenti di geometria per fotogramma. Risorse possedute dal mondo, distruzione idempotente. Il renderer resta Three r180; le linee guida di ottimizzazione più recenti sono applicate solo dove compatibili.

Le prove CPU copriranno percorso chiuso/finito, passaggi liberi, elementi distintivi, budget e rilascio risorse. Le catture con il browser saranno acquisite in uno slot GPU esclusivo. Le card finali proverranno dagli ambienti reali del gioco.

## Implementazione e finiture finali

I passaggi sono reali: il portale Arcade, il ponte di cronometraggio, il libro-ponte e l’hangar seguono l’ascissa della pista. Il galeone è appoggiato su un invaso di cantiere e si attraversa sotto la chiglia sollevata. Ha scafo sagomato, tavolato, sartie, sei vele curve, cabina vetrata e dodici cannoni. L’isola lascia vedere la laguna intorno alla sua costa, anziché proseguire come una distesa infinita di sabbia.

La sala giochi comprende cabinati sagomati con schermo CRT, insegna, grafica laterale, gettoniera e joystick, oltre a piccoli flipper. I box del paddock hanno cornici, serramenti, pannelli, tetto e una tribuna a gradoni. I materiali restano semplificati per il gioco mobile: non si tratta di scansioni fotogrammetriche di edifici o imbarcazioni.

Le cinque famiglie di texture originali occupano complessivamente 832 KiB di dati base prima delle mipmap; ogni mondo alloca soltanto quelle utilizzate. Il pigmento usa sRGB, il rilievo e la rugosità dati lineari. Legno e tela condividono ciascuno una mappa di rilievo/rugosità. La geometria istanziata dei nuovi landmark rimane sotto 13mila triangoli per mondo.

| Mondo | Mesh/draw statiche della scenografia mobile | Triangoli dei nuovi landmark |
| --- | ---: | ---: |
| Arcade | 23 | 12252 |
| Paddock | 19 | 2076 |
| Galeone | 28 | 12880 |
| Cameretta | 26 | 144 |
| Orbita | 23 | 268 |
| Marea | 22 | 0 (tubi nel sistema di gallerie) |

I conteggi sono strutturali del mondo isolato: escludono auto, pista, riflessi e altri passaggi del renderer. Non sono una promessa di FPS.

## Verifiche

29 test CPU mirati passano: otto percorsi distinti e chiusi, gate fuori da salti/gallerie, corsie inquadrate nelle quattro viste a 30/60/120 Hz sia verticali sia orizzontali, volume libero delle strutture, atlanti entro budget e rilascio risorse esattamente una volta. Arcade vieta precipitazioni esterne; le nuove confluenze sono escluse dagli imprevisti di superficie. Un raycast sulle facce reali degli schermi e delle insegne verifica che non vengano coperte dal bordo smussato dei cabinati.

La verifica Chrome su sei ambienti ha completato caricamento e passaggio attraverso i menu senza errori JavaScript, shader o 404. Marea è stata controllata anche dalla camera di guida nel punto più profondo: strada a−1,85m, acqua a−0,25m, auto centrale e visibile. La prima cattura nera era un errore del probe fermato dopo un ridimensionamento del buffer; la cattura corretta esegue il render finale esplicitamente, senza alterare il runtime.

Le card sono esportate dalle scene reali a 640×360; i close-up sono catture a 390×844 con DPR 2. Le verifiche sono state fatte su Chrome del computer ospite, non su un iPhone fisico; il benchmark prestazioni è separato.


Il fondale usa ora la stessa `field.height` della fisica: Marea scende a −2,5 m oltre la costa e il Galeone scende alla stessa quota fuori dal bordo esatto dell’isola. La geometria visibile e il contatto delle auto incidentate non divergono più in quelle aree.

## Prove conservate

- [Cabinato finale: insegna, CRT e comandi](qa49-worlds/arcade-close.png).
- [Galeone finale: tavolato, tela, cabina e cannoni](qa49-worlds/galleon-close.png).
- [Camera reale nel tubo sommerso](qa49-worlds/seaside-tube.png).
- [Dati e limiti delle verifiche](worlds49-checks.json).
- [Manifest delle tre card effettive](../assets/env49/manifest.json).

La navigazione sui sei ambienti è seguita da due passaggi di verifica delle finiture: Arcade/Galeone dopo l’aggiunta degli atlanti, poi Arcade dopo la correzione del bordo dello schermo. Le prove salvate mostrano soltanto queste versioni finali. Le tre card non sono concept art: raffigurano scene effettive, con una camera di presentazione dedicata.
