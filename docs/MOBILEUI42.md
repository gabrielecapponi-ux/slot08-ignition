# Paddock e HUD mobile · release 42

Il menu distingue tre destinazioni con testo sempre visibile: **Gara, Garage, Impostazioni**. La palette lime/charcoal mantiene la firma SLOT 08; Railcut GT rimane su titoli e numeri, system-ui sui testi e sui comandi. Nessuna nuova libreria, immagine di gioco o font esterno.

## Struttura

- Home e configurazione hanno un solo contenitore scorrevole, con margini `safe-area`. Le righe della griglia usano l’altezza del contenuto: la copertina non può più schiacciare titolo, selettore difficoltà e modalità.
- Tutte le modalità, i 100 circuiti della campagna e le sei sfide tecniche mantengono gli ID e i listener esistenti. Le sfide rimangono nel disclosure esplicito sotto il circuito in evidenza.
- Impostazioni raccoglie grafica, audio/mixer, schermo intero, guida e vista HUD. Prima di aprire un dialog figlio chiude il proprio: un solo modal attivo e input di guida rilasciato.
- In gara restano giro, tempo, posizione, minimappa, velocità e avvisi. Cambio corsia è sempre sopra l’acceleratore. La fila di avvisi segue il flusso del contenuto: non condivide coordinate fisse con altri testi.
- **Dati e camera** apre in pausa una scheda scorrevole con mappa completa, tutte le camere, record, aderenza, intertempi, classifica, slider e preset del gas per ciascun pilota. Alla chiusura riprende soltanto una gara che la scheda stessa aveva messo in pausa. Nessuna ripresa dopo fine sessione o distruzione dell’HUD.
- In locale sono presenti soltanto i piloti attivi; a tre piloti su 320 px il disegno decorativo del pulsante gas lascia spazio al testo. Il pulsante e il controllo analogico restano invariati.

Target principali: 56 px nella navigazione verticale, 48 px in orizzontale, almeno 44 px nei dialog e 54 px per i pedali. Corpo 14–16 px; piccole etichette HUD 11–13 px accompagnano numeri 16–29 px. La transizione dei pannelli dura 220 ms, si interrompe correttamente e rispetta `prefers-reduced-motion`.

## Verifiche

**7/7 test CPU mirati** (`mobile-ui42`, `input-controls`, `sectors`, `start-signal`): rilascio del gas, pausa/ripresa della fase corretta, chiusura nativa, attivazioni ripetute, nessuna ripresa di una pausa preesistente, pulizia dei listener e passaggio tra modal.

Browser Chrome, viewport emulati **320×568, 390×844 e 844×390**, DPR 1:

- Nessun errore JavaScript; larghezza scrollabile della home uguale alla larghezza disponibile: 296, 362 e 804 px rispettivamente.
- Toolbar con testi Gara/Garage/Impostazioni e target misurati 56 px portrait / 48 px landscape.
- Giro completo home → Grand Prix → gara → Dati → potenza 65% → ripresa.
- Pausa → Impostazioni → Grafica mantiene lo stato `paused`; il dialog Impostazioni è già chiuso.
- Sei scelte tecniche presenti; selezionata e aperta la variante 68.
- Tre piloti su 320 px: tre colonne da 96 px distinte, con cambio sopra gas. In singolo, i due slot non utilizzati restano `display:none`.
- Selezione con movimento ridotto e rotazione portrait/landscape controllate.

Dati: [mobileui42-checks.json](mobileui42-checks.json). Immagini del gioco reale: [home](mobileui42-home.png), [HUD portrait](mobileui42-race-portrait.png), [HUD landscape](mobileui42-race-landscape.png), [scheda dati](mobileui42-telemetry.png).

Questi controlli verificano layout e comportamento del browser; non costituiscono un benchmark FPS né un collaudo su iPhone/Android fisici. Le immagini sono state catturate prima dell’ultima regola puramente decorativa del plunger per locale a tre piloti sotto 380 px; i quattro screenshot allegati non sono interessati da quella regola.
