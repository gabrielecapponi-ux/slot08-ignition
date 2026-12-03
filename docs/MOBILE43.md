# Slot 08 · versione 43

Aggiornamento del gioco principale dalla versione 42 (`5829743`). Crediti, acquisti e progressi sono conservati. La release risponde alle anteprime ancora assenti, ai riflessi delle auto sulla pista, alle vernici più accese, alla competitività e alle telecamere.

## Garage: diagnosi riprodotta e correzioni

Il disegno poteva avvenire prima dell'arrivo dei modelli e finire nella cache senza essere ridisegnato al termine del caricamento. La cache ora dipende anche dalla revisione delle risorse e dall'identità del modello esatto. Un caricamento fallito non resta bloccato per tutta la sessione: il comando **Riprova anteprima** ritenta la risorsa, senza ripetere download a ogni fotogramma.

L'audit ha riprodotto otto configurazioni di serie vuote, dovute a pezzi integrati o assenti e selettori incompleti: ali sui telai 1/3/4/6, scarichi sui telai 2/6/7/8. Il garage riconosce ora anche lo spoiler della Berlinetta e la lamiera del cofano. Quando non esiste un'appendice separata, mostra il contesto della vera auto selezionata e una spiegazione. Non sostituisce la vettura con la GT iniziale.

Le sfumature delle miniature sono interpolate sulle superfici. Se il canvas non è disponibile o il modello non arriva, l'immagine di riferimento corrisponde al pezzo e al livello richiesti; sei piccoli atlanti dei veri modelli aggiungono circa 126 KB compressi e si caricano soltanto in caso di errore.

Il controllo sui pixel copre **54 configurazioni di serie + 60 ricambi esterni + 186 livelli meccanici = 300 anteprime**. [Report garage](GARAGE43.md).

## Pista e auto

La trama del carbonio è più fine e la normal map meno aggressiva sotto la resina lucida. Le vernici aumentano saturazione e brillantezza mantenendo la tinta scelta; bianco e nero restano neutri. I riflessi contengono le geometrie reali delle auto montate, con un passaggio grafico separato limitato alle vetture vicine. Il piano segue inclinazione e pendenza locali. Sui loop il riflesso locale si attenua, e resta l'illuminazione HDR.

Il limite del passaggio riflesso è 512 px sul lato lungo in mobile, 768 su desktop; il canvas di gara mantiene il profilo 4K/120 adattivo della 42. I profili dedicati alla fluidità omettono il nuovo passaggio per ridurre il carico. [Implementazione e limiti](SURFACES43.md).

## Nuove Esse e competizione

Dalla home aprire **10 sfide tecniche · Esse e chicane**, scegliere il circuito e preparare la gara. Quattro nuove sequenze si aggiungono alle sei precedenti, senza rinumerare i salvataggi:

| Circuito | Variante | Lunghezza |
| --- | --- | --- |
| Esse del Castagneto | 52 | 206 m |
| Chicane delle Maree | 58 | 207 m |
| Doppia Esse della Cava | 62 | 230 m |
| Passo dei Quattro Ritmi | 67 | 213 m |

Ogni nuova geometria alterna sei inversioni di curvatura, con raccordi e gallerie fuori dagli scambi. Gli avversari avanzati controllano il gas in base al carico reale, anticipano la frenata, reagiscono alla sbandata e stimano il tempo sulle corsie disponibili. Non ricevono forze aggiuntive, aderenza privilegiata o recuperi artificiali della posizione. Rookie conserva la guida precedente.

Nei confronti isolati con stesso hardware e stessi seed, il tempo medio migliora di circa 1,5% per Club e Pro. Nelle gare con traffico la pressione del gruppo aumenta: a variante 67 la stessa auto potenziata passa dal terzo al quinto posto contro i nuovi rivali, mentre gli incidenti complessivi degli avversari nel campione scendono da sette a due. Il miglior tempo del leader medio resta sostanzialmente invariato nel campione con traffico. I potenziamenti restano decisivi e l'inizio della campagna accessibile.

[Bilanciamento, dati e riproducibilità](RACECRAFT43.md).

## Telecamere

Il cambio vista si vede anche durante la pausa, senza dover riprendere la gara. Uscendo dall'officina viene ripristinata la camera della pista. La vista Macro raccorda correttamente il giro della morte. Durante un incidente vicino a una galleria, il vincolo usa la posizione reale della carrozzeria, evitando di trattenere la camera dentro il tunnel dopo l'uscita.

L'inquadratura usa gli otto vertici del modello effettivo, anziché una sfera fissa, e mantiene l'auto al centro senza spingere inutilmente la lente contro la galleria. Verificati 24 casi nel browser e tutte le nuove Esse con clock simulati a 30/60/120 Hz. [Report camere](CAMERA43.md).

## Verifiche finali

I test del garage includono risposte di rete fallite, recupero, canvas nullo e arrivo tardivo dei modelli. Le prove visive usano Chrome con viewport mobili e la GPU del computer: non costituiscono una misura su Safari/iPhone fisico. La versione offline include anche le nuove immagini di emergenza: avvio, gara, anteprima incorporata e Riprova verificati senza richieste HTTP. [Offline](offline43-checks.json) · [Compatibilità senza WebGL](fallback43-checks.json) · [Flussi e recupero grafico](mobile43-flows.json).

Prova finale isolata: Chrome mobile emulato 390 × 844, DPR 3, otto auto, audio acceso e nuovi riflessi. Dopo 25 s di guida, finestra di 10 s senza screenshot: **1774 × 3840** per tutti i 602 campioni, **60,00 fps**, intervallo massimo **16,8 ms**, zero intervalli oltre 50 ms e CPU render media **2,10 ms**. Nessun errore JavaScript o richiesta fallita. Il display del computer è a 60 Hz; i 120 Hz sono verificati nei clock simulati, non su telefono fisico.

Le misure di fluidità finali sono in [performance43-checks.json](performance43-checks.json); i controlli complessivi in [QA.md](../QA.md).
