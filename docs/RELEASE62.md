# SLOT08 62.0.0

## Avanzamento
- Ogni mondo è una **categoria**: tutte le auto partono dalla stessa base e i pezzi aggiungono un piccolo passo. Un ricambio vale una o due posizioni, il resto è guida.
- Ogni categoria ammette ricambi fino a uno stadio (1 di 6 nel primo mondo, 6 dal sesto). Chi possiede già pezzi più forti li conserva: contano fino al limite.
- Sei gare per mondo mettono **un pezzo in palio**, montato da un rivale con nome: bisogna arrivare sul podio davanti a lui. Chi lo ha già riceve crediti.
- La forza di auto e griglia si legge prima di partire. I pezzi sono della scuderia, valgono su tutte le auto.

## Gare
- Sette tipi: gara, eliminazione, caccia, fuga, notturna, pista impazzita, duello.
- **Riavvolgi**: dopo un'uscita la gara torna indietro di un secondo e mezzo (3 usi da esordiente, 2 club, 1 oltre). Il cronometro non torna indietro. Ogni uso risparmiato vale 120 punti.

## Storia
- Scene a metà mondo, dialoghi a tutto schermo davanti al mondo. Ogni capitano battuto chiede di entrare in squadra (+9% energia al via) o lascia una cassa di crediti. Il finale cambia con le scelte.

## Schermate
- Home in una sola schermata: prossima gara, pezzo in palio, otto capitani su un binario.
- Campionato su una pista vera con dieci fermate. Ottanta anteprime fotografate dentro il gioco, una per gara.

## Grafica
- **Asfalto a grandezza vera**: la foto copre circa 70 cm di strada e un'auto è lunga 0,3 unità; prima le pietre erano 3,5 volte troppo grandi (`TILE` in `real55.js`). L'umidità sfuma in metri, senza macchie dai bordi netti.
- **Riflessi della strada** (`lens55.js`): i raggi ora partono dal fotogramma decentrato (prima lo ignoravano e il riflesso era fuori posto sugli schermi larghi), Fresnel di Schlick (4,5% dall'alto, specchio di taglio), dispersione GGX, due raggi per pixel su computer e uno su telefono.
- **Sonda di riflesso** (`probe62.js`): sei viste dal posto dell'auto, una faccia a fotogramma (una ogni due su telefono), sfumate fra loro. Vernice, vetri e metalli riflettono guardrail, neon e archi veri.
- **Luce**: i neon illuminano l'asfalto (sorgente lineare), i fari del giocatore accendono strada e guardrail, alone sotto scocca quasi spento, ombre a contatto più scure.
- **Obiettivo**: telecamera più bassa e vicina, riga di luce orizzontale sulle luci forti.
- **Strada che si torce**: negli avvitamenti il piano è tessuto a strisce strette; le guide non affondano più nell'asfalto. Ombre senza righine sul telefono.

## Luce HDR
- `src/render/hdr62.js`: dove schermo e browser lo permettono, un secondo piano WebGPU aggiunge luce oltre il bianco solo su fari, scintille e riflessi. Altrove non si carica nulla.
- La luce ha sempre una copertura reale (`cover`). Nel motore di Safari i valori oltre il bianco diventavano macchie verdi e viola: su iPhone e Safari parte spenta e si accende da Impostazioni › Grafica › **Luce HDR** (`slot08.hdr`).

## Controllo finale prima della pubblicazione
- Dopo un pezzo vinto o un capitano battuto il pulsante di fine gara non rispondeva: ora porta alla gara dopo, e il congedo del capitano si vede prima di cambiare mondo.
- La scheda della Home apre la gara che mostra; il tasto principale dice «Sfida …» quando il duello è pronto.
- La scelta «In squadra / crediti» non si perde più: chi non ha risposto, o aveva già battuto il capitano nella 60, la ritrova alla gara dopo.
- Riavvolgi a cavallo di un taglio: tornano le auto e torna anche il taglio. Il tasto R vale solo dopo un'uscita, come il pulsante.
- Una caccia persa dice «Preda scappata», non «5° posto». Ricominciare durante il nastro non lascia più lo schermo spento.
- Riflessi: in garage e nei profili leggeri l'auto non riflette più l'ultima pista. Dopo una perdita della grafica le particelle si ricreano. Lo scaricamento degli oggetti fisici ha un limite di 9 secondi.
- `SLOT08.html` (copia fuori rete) incorpora anteprime, asfalto, film e suoni: prima si fermava all'avvio. La costruzione ora fallisce se un file resta fuori.
- Test nuovi: `tests/flow62.test.js` e tre casi in `tests/result47.test.js`.

## Salvataggi
- `slot08.profile.v2` e `restartRevision 53` invariati: progressi, crediti e pezzi restano.

## 62.0.1
- iPhone 14 Pro in orizzontale: nella mappa stelle, testi e «Vai in griglia» restano fuori dalla fascia della Dynamic Island e dalla barra Home; la foto arriva fino al bordo. Anche i tasti visuale del garage stanno sopra la barra Home.
- Riflessi: un pixel non valido nella pellicola della sonda, una volta sfumato, riempiva le auto di bianco e nero per un paio di secondi (gare 5 e 10 su dieci controllate). Ora nessun materiale può scriverlo e la lettura dei riflessi lo scarta.
- Corsia dei box: si ferma al bordo della strada; prima finiva con un taglio dritto sopra l'asfalto.

## 62.0.2
Provata nel simulatore Apple di iPhone 14 Pro (iOS 27.3), aperta da Safari e dall'icona sulla schermata Home.
- Primo avvio e garage: i materiali venivano preparati per lo schermo, mentre il fotogramma si disegna su un'immagine HDR intermedia. Risultato: tutto preparato due volte, la seconda a schermo bloccato sul 95%. Ora `Scene3D.compileFrame` prepara quelli giusti (111 programmi invece di 173 al primo avvio).
- Garage: la pista nascosta non viene più preparata, e il riflesso del pavimento taglia la scena con la lente (`clipAtPlane` in `studio60.js`) invece che con un piano di taglio, che raddoppiava ogni materiale. Da 125 programmi a 25.
- Una pressione un po' lunga su un pulsante dei menu lo preme, invece di selezionarne la scritta.
