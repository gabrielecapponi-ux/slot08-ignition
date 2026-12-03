# SLOT08 · Impronte, meteo e imprevisti coerenti, versione 45

Le regole condivise di `environment-rules.js` distinguono l’atmosfera dall’ambiente visibile. La pista sottomarina corre dentro una cupola asciutta con aria; quella lunare è esposta al vuoto.

| Ambiente | Meteo automatico | Depositi naturali | Fumo pneumatici |
|---|---|---|---|
|Cameretta|Asciutto|Nessun detrito casuale naturale|Possibile nell’aria interna|
|Giardino|Asciutto, pioggia, caldo|Foglie/graniglia; acqua quando piove|Secondo superficie reale|
|Mare|Asciutto, pioggia, caldo|Polvere/graniglia; acqua quando piove|Secondo superficie reale|
|Orbita|Asciutto|Regolite e frammenti di roccia|Assente nel vuoto|
|Abissi, dentro cupola|Asciutto|Nessuna precipitazione o deposito esterno|Possibile nell’aria interna|

Cameretta, orbita e cupola ignorano anche una precedente scelta manuale di pioggia/neve/sabbia: non esiste la relativa causa fisica. Gli ambienti esterni esistenti conservano la scelta manuale; AUTO resta deterministico e coerente col clima. La neve elimina le foglie stagionali, il ghiaccio richiede meteo nevoso; gli ambienti freddi asciutti non generano ghiaccio arbitrario.

## Cause e posizione

- Le vecchie coste, banchine e piste notturne asciutte non ricevono più chiazze d’acqua senza pioggia. Dove serve un deposito fisso viene usata graniglia, con materiale e resistenza corrispondenti.
- Una nuova pozza casuale richiede pioggia, tutta l’impronta esposta e pendenza contenuta. Se esiste `RainWater`, devono già esserci almeno 0,35 di bagnato e 0,08 mm di acqua: non appare istantaneamente all’avvio. Il modello di accumulo della versione 41 resta invariato.
- Una perdita d’olio può stare solo dietro una vettura in movimento nella stessa corsia, entro 4 m. La chiazza conserva `source.kind='vehicle'`, ID/nome e avviso “OLIO PERSO DA …”. Non compare davanti a un giocatore solo e fermo.
- L’intera zona evita tetti, scambi, rampe/gap, inversioni e biforcazioni sospese. Acqua, ghiaccio e neve usano la stessa esposizione dei fiocchi/gocce: un ponte sopra la carreggiata impedisce la deposizione sul piano inferiore. Le altre auto mantengono lo spazio di sicurezza già previsto dallo spawn.

La namespace dei record delle condizioni passa a 45 nell’integrazione: i vecchi risultati restano salvati, ma non vengono confrontati con depositi diversi.

## Effetti delle ruote

Il profilo della superficie è un oggetto immutabile riutilizzato: asfalto/gomma possono produrre fumo e segno pneumatico; graniglia/polvere/sabbia producono polvere colorata senza strisce nere; ghiaccio, neve, olio e foglie non diventano fumo caldo di gomma. Gli spruzzi seguono ancora il bagnato reale, con quantità derivate dal film accumulato. Non sono state aggiunte bolle alle ruote dentro la cupola. Nel vuoto vengono soppressi i pennacchi atmosferici anche sui contatti; le scintille da contatto metallico del sistema separato restano possibili.

Restano gli stessi pool:128 pennacchi,320 segmenti di traccia,80 particelle di spruzzo; stessi materiali e passaggi GPU. Nessuna nuova texture, shader variant o allocazione per il profilo nel ciclo dei fotogrammi. La geometria di foglie, ghiaccio e liquidi della versione 41 resta invariata.

## Verifica e limiti

47/47 test mirati nel collaudo di questo intervento; i test `environment45` verificano 5 ambienti× 5 scelte meteo, i vecchi 15 circuiti asciutti, sorgente olio, film pioggia, tetti/scambi/gap/deck inferiore, fumo nel vuoto rispetto alla cupola e conservazione dei pool. I test precedenti confermano dissolvenza, pausa, reduced motion, distruzione risorse, aderenza comune e traiettorie Rookie.

La distribuzione resta una simulazione di gioco a zone: non calcola trasporto fisico di ogni foglia o perdita reale di lubrificante dal motore. La causa della perdita d’olio è rappresentata dalla vettura passata e dall’avviso, senza un nuovo emettitore sul veicolo. Nessun collaudo GPU è stato eseguito da questo agente; il collaudo visivo generale appartiene all’integrazione della release.
