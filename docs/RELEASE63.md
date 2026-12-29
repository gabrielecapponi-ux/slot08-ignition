# SLOT08 63.0.0

## Velocità sul telefono
- **Apertura**: la pagina chiede tutti i moduli insieme (prima 226 file uno dopo l'altro) e il menu si apre subito; la prima gara si prepara dietro. Dalla seconda apertura i file arrivano dal telefono (`sw.js`): la pagina e il numero di versione si chiedono sempre prima al server.
- **Disegno**: circa metà dei triangoli in vista (`detail63.js`, guardrail e binari a profilo leggero, ombre semplificate), mesh grandi divise in zone, tela senza copia quadrupla (circa 250 MB in meno).
- **Uscita a misura di schermo**: sul telefono l'immagine esce con i pixel reali del vetro (2556 × 1179 su iPhone 14 Pro). Il 4K veniva scartato dallo schermo dopo averlo pagato in calore. Su computer resta il 4K.
- Se lo schermo è fermo a 30 immagini al secondo (risparmio energetico) il gioco lo dice prima della partenza.

## Luce HDR su iPhone
- `src/render/glow63.js`: Safari mostra immagini HDR ma non un disegno 3D HDR. Fanali, fari, tubi al neon e lampade dei mondi portano ciascuno una piccola immagine HDR (PNG 16 bit, curva PQ, `scripts/hdr-glow.py`), mossa sopra la gara. Un francobollo 48 × 24 riletto dalla scheda grafica spegne le luci coperte.
- Verificato nel motore di Safari 26.6 su Mac: i livelli risultano HDR, 4,9 volte il bianco. **Non verificato su un iPhone vero.** Gli altri browser usano ancora `hdr62.js`.

## Immagine
- **Pista laccata**: nero lucido, grana fine, righe sottili lungo il giro, sole morbido, riflessi netti (`real55.js`, `lens55.js`).
- **Cinque ore di luce** per mondo (`HOURS63` in `mood54.js`): notte fonda, luci accese, ora blu, ultimo sole, insegne.
- **Esposizione che si adatta** come una cinepresa, zona per zona; aloni colorati; curva di stampa.
- Barriere e cordoli verniciati, colori propri di ogni mondo; vernice pulita con due mani di lacca; quattro impronte scure sotto le gomme; fari puntiformi da vicino.
- Camera ad altezza paraurti: sale prima delle curve strette e dopo i dossi.

## Automobili
- **Nove auto nuove, disegni originali**: Lama 08 (supercar), Quadra 8 (fuoristrada di lusso), Falco Prototipo, Tornante Rally, Marchesa GT, Duna (buggy), Cala Aperta (4x4 scoperto), Colosso (pick-up), Ombra Nera (hypercar). Nessuna carrozzeria di marca in gara o nel garage.
- Vernici satinate (`src/game/paints63.js`): il codice salvato non cambia, cambia solo il pigmento. `signal63` tiene i nomi e i puntini della mappa leggibili anche per le auto nere.
- Catena di lavoro, una volta per auto: foto di studio -> ricostruzione 3D -> `scripts/art/forge63.py` (scala, assi, simmetria) -> `wheels63.py` (ruote vere e rotonde) -> `dress63.py` (vernice, neri, vetri scelti uno per uno, luci, alettone separato, pulizia) -> `manifest63.py`. Schede del garage: `pictures63.py`. Vista 2D: `blender/fleet63_turntable.py`.
- Peso: 2,0-2,8 MB su computer, 0,76-1,21 MB su telefono; 31-44 mila triangoli sul telefono. Fuori 1,5 MB di vecchia usura da scaricare, le cartelle `mesh61`, `fleet46`, `fleet48`, `fleet49` e i progetti Blender vecchi (restano nella storia di Git).
- Rivali con auto diverse in griglia (`grid63.js`), sempre di serie: i potenziamenti non cambiano piu la forma dell'auto, solo i pezzi scelti a mano.
- Garage: ricambi misurati sulla carrozzeria nuova (`part-fitting50.js`); splitter e fondo sotto il paraurti anche sui fuoristrada; tolta la piastra generica del telaio; niente piu sedili generici (tolta anche la scelta del loro colore, il valore salvato resta).

## Motore di gioco
- **Bivio che allunga** (46 gare, `detour63.js`): chi sbaglia corsia prende il giro lungo. Cartello e avviso prima del bivio.
- **Monobinario** (38 gare): le corsie si uniscono in una sola, passa chi arriva primo (`fork63.js`, `merge51.js`).
- **Regista** (`director63.js`): legge come sta guidando il giocatore e regola gli avversari; **rivali con memoria** delle gare passate.
- 60 circuiti sono cambiati: ripartono con un record nuovo. I vecchi tempi restano nel salvataggio ma non si confrontano piu.

## Rifiniture del 29/12/2026
- **Controluce** (`softGlint63` in `real55.js`): binari, pavimento, asfalto e vernice hanno un tetto morbido al riflesso diretto. Prima, correndo verso la lampada bassa, bruciavano e coprivano l'auto.
- **Officina** (`bindWorkshopTrim` in `scene3d.js`): i neri satinati tengono il 30% del riflesso delle lampade; luce principale 1,9, esposizione 1,25.
- **Telecamera** (`glued63` in `rig.js`): se un avversario è attaccato dietro nella stessa corsia, si alza e guarda sopra il suo tetto. Test: `tail-camera63.test.js`.
- **Cartelli dei bivi** (`signView63` in `detour63.js`): nessun paletto davanti; l'avviso a sinistra non finisce più sotto l'annuncio al centro.
- **Scuola guida**: pulsante visibile a chi non ha ancora vinto, tre lezioni di una frase (testo diverso per dito e tastiera), riquadro che non copre l'auto. Alla fine parte la prima gara della storia.
- L'esportazione per After Effects non compare sul telefono.
- **Copia sul telefono (`sw.js`)**: quando arriva una versione nuova, la copia vecchia si cancella e la guida vecchia si fa da parte, così codice nuovo e immagini vecchie non si mescolano (`tests/phone-copy63.test.js`). Provato in Chrome e nel motore di Safari: seconda apertura con circa 30 richieste invece di circa 320, apertura senza rete, passaggio a una versione finta 63.0.9. Mai provato su un iPhone vero.

## Verifiche ancora aperte
- iPhone vero: fluidità, calore, HDR.
- I filmati della storia mostrano ancora le auto vecchie.
