# Worlds 7 — modifiche del 29 novembre 2026

Richiesta: cambio corsia sopra acceleratore, auto sempre centrale, incidenti animati, auto e ambientazioni più credibili con colori brillanti, uso reale di Blender e After Effects, imprevisti frequenti e variabili con conseguenze.

## Comportamento

La camera centra il punto della carrozzeria trasformato con gli stessi bank/pitch/roll e interpolazione usati nel rendering. Smorza solo la distanza/orientamento dell’inseguimento. Una sagoma tenue rende riconoscibile la GT se coperta dalla scenografia. Tutte le viste seguono P1; le panoramiche locali includono gli altri giocatori allargando la distanza. I controlli impilano SCAMBIO sopra ACCELERA in tutti i layout.

Olio, acqua, ghiaia, detriti e vento vengono distribuiti con un seed nuovo per ciascuna sessione. Il seed esplicito permette test ripetibili. Zone limitate a una corsia, preavviso 1,1–1,8 secondi, durata 10–16 secondi; fino a quattro contemporanee e nessun blocco sovrapposto delle due corsie. Cadenza 3,5–6,8 secondi con probabilità .28 di intervalli 1,6–2,8. La posizione dipende da un pilota in movimento scelto casualmente, non dal vantaggio in classifica. Tutte le auto ricevono la stessa fisica; i bot reagiscono con gas e scambio normali.

Gli incidenti conservano distanza/giro, durano tre secondi e terminano con un recupero animato negli ultimi .5 secondi. Rotazioni, rimbalzi e scintille corrispondono allo stato fisico. Le scintille decorative si disabilitano con movimento ridotto; nessuna scossa obbligatoria dello schermo.

## Asset e resa

GT e cinque props originali creati in Blender locale, verificati mediante export e reimport GLB; nessuna generazione o risorsa a pagamento. Quattro gruppi di ruote stock girano indipendentemente, pinze freno ferme sul telaio. Materiali fisici con clear coat e ambiente riflesso. Terreno continuo, alberi con rami e foglie, coste irregolari, grana fine delle superfici, erba sul bordo e cielo più naturale. Resta una resa da gioco 3D, non una fotografia.

Composizione After Effects dedicata e salvata, 16 fotogrammi di scintille verificati, master AEP e atlante RGBA utilizzato nel gioco. L’export gestito dal colore appiattiva l’alfa: corretto esportando i fotogrammi raw e verificando che il canale alfa includa zero prima del packaging.

## Accettazione

- Proiezione della carrozzeria al centro su 15 tracciati, quattro camere, tre rapporti schermo, sbandata/incidente/rientro.
- Nessuna intersezione del terreno con l’intera sede stradale campionata ogni .25 m.
- Effetti degli imprevisti misurabili e identici per persona e bot; pausa, tutorial, scadenza, cambi corsia e wrap del traguardo verificati.
- Prova browser della gara e dello standalone, screenshot desktop/mobile e verifica dei controlli locali.
- Crediti e acquisti conservati, namespace record worlds-7 separato.

Metodo: adattamento del workflow quick-design della skill game-design-skill alla modifica già autorizzata dall’utente; i parametri sono decisioni di progetto con test, non soglie scientifiche.
