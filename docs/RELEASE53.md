# Slot08 53 — note di versione (22 dicembre 2026)

Continua la 52.0.0 (`6f5bab7`). La storia Arcade parte da zero per tutti; la carriera di prima è copiata nel browser e si può riprendere dall’Archivio. Gli id delle gare non cambiano. I tempi record della 53 hanno una chiave nuova (`rules53`) perché scia e rivali cambiano la gara: quelli vecchi restano salvati ma non vengono confrontati.

## Che cosa cambia

- **Sfondi**: otto panorami nuovi (striscia da 180 gradi ripetuta, 8192 px su computer e 4096 su telefono) e un'officina fotografica nel garage. File in `assets/environments53/`, codice in `src/render/world-look53.js`.
- **Telecamera**: sugli schermi larghi l'obiettivo sale del 17% nelle viste Drone e Da dietro, così l'orizzonte entra nell'inquadratura. L'auto resta centrata in orizzontale. Su telefono verticale, in galleria e nelle acrobazie resta al centro come prima. Un solo numero in `lensRise()` (`src/camera/rig.js`).
- **Piste assurde**: otto circuiti con giri della morte, avvitamenti, spirali, gobbe e salti (`src/track/absurd53.js`). Sono sempre aperti, danno crediti e record ma non stelle.
- **Rivali**: ognuno ha un carattere e una forma che cambia a ogni gara, e può sbagliare sotto pressione (`src/game/rivals53.js`). Pro e Hyper sono più veloci e con imprevisti più fitti e meno preavviso.
- **Scia**: chi segue da vicino nella stessa corsia ha metà della resistenza dell'aria. Vale allo stesso modo per tutti (`src/physics/slipstream53.js`). La casella della velocità si accende con la scritta Scia.
- **Effetti**: linee d'aria in velocità, scintille all'atterraggio, coriandoli sul podio (`src/render/race-fx53.js`), spenti con il movimento ridotto.
- **Interfaccia**: home, menu, preparazione gara, garage e risultato con un solo stile (`src/ui/studio53.css`). Le schede dei mondi sono fotogrammi veri del gioco.

## Arcade: L’ultima scintilla

- **Storia** (`src/game/story53.js`, `src/ui/arcade53.js`): otto mondi, otto capitani con volto e voce. Le scene appaiono una volta e si possono saltare. In gara i rivali commentano sorpassi e uscite.
- **Punti e boss** (`src/game/arcade53.js`): finire una gara apre la successiva; la somma dei migliori punteggi delle prime nove gare apre il duello; solo battere il boss apre il mondo dopo. Soglie: 7.000, 8.500, 9.500, 10.300, 10.900, 11.500, 12.000, 12.500. Il duello è uno contro uno: il boss accelera a ogni giro, annunciandolo.
- **Potenziamenti** (`src/game/powers53.js`): il Turbo c’è dall’inizio, gli altri otto si vincono battendo i capitani. Quelli attivi costano energia, che si ricarica con le celle in pista, la scia, i sorpassi, le derapate e i giri puliti. I rivali seguono le stesse regole. Comando: pulsante, scorrimento verso l’alto o tasto X. L’onda si schiva cambiando corsia.
- **Salvataggi** (`src/game/profile.js`): `beginArcade53()` copia il profilo in `slot08.before-arcade53` prima di ripartire; se la copia non riesce non cancella nulla. `swapCareer53()` scambia le due carriere senza perderne nessuna. Restano tempi record e tutorial.
- Gare singole, gare locali e Archivio non usano energia e potenziamenti; le piste assurde sì.

## Telefono

- **Un pollice solo** (`src/input/swipe53.js`): tenere premuto ovunque dà gas, scorrere veloce di lato prenota lo scambio. Lo scorrimento non annulla mai una prenotazione; per annullare resta il pulsante.
- **Partenza perfetta e fionda** (`src/physics/turbo53.js`): premere il gas entro 0,22 s dal via, oppure cambiare corsia mentre si è in scia, dà circa un secondo di coppia in più. La velocità massima non cambia. Tenere premuto da prima vale come partenza normale. È riservato a chi guida, i rivali non lo usano.
- **Ricomincia** in pausa e **Rifai la gara** a fine corsa ripartono subito dal semaforo.
- **Vibrazione** su urti, uscite, scambi e atterraggi, con interruttore nelle impostazioni (`src/input/device53.js`). Safari su iPhone non la offre ai siti: lì la voce non compare.
- **Schermo sempre acceso** in gara e richiesta al browser di non cancellare i salvataggi, dove sono disponibili.
- In orizzontale la pausa e le prove di abilità stanno intere nello schermo.

## Difetti corretti

- Tre auto quasi affiancate all'imbuto potevano darsi la precedenza a vicenda e restare ferme per sempre: ora l'ordine è netto (`src/ai/merge51.js`).
- Su una curva corta molto inclinata un'auto poteva scivolare fuori anche da ferma: `safeBanks()` limita l'inclinazione delle piste nuove.
- La mappa dei moduli e la versione a file unico ignorano i file `._` che macOS crea sui dischi esterni.

## Immagini generate

Panorami, copertina e filmato della home vengono da Higgsfield (`gpt_image_2_5`, `seedance_2_5`); 173 crediti in totale, compresi i nove ritratti dei personaggi (`assets/story53/`). Le schede dei mondi sono schermate del gioco.

## Limiti

- 4K a 60 fps dipende dal dispositivo: la risoluzione scende da sola quando serve.
- Le misure sono fatte con Chrome sulla GPU del Mac, anche con CPU rallentata. Nessuna prova su un iPhone vero.
- L'audio non è stato cambiato né ascoltato.
