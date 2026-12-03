# AUDIO41 — slot elettriche e contatti fisici

Il suono è originale e procedurale: rotore, commutazione, pignone, spazzole, pneumatici sulla pista, rilascio del comando, piccoli urti. Il timbro segue velocità e carico della singola auto; la famiglia Brushless dei livelli 26–30 ha meno rumore di contatto. Non sono stati campionati video, giochi, registrazioni commerciali o motori a combustione.

[Confronto riproducibile con player](audio41/index.html) · [Dati PCM misurati](audio41/measurements.json) · [Spettro](audio41/spectrum.svg) · [Rapporto ascolto e limiti](audio41/listening-report.json)

## Scelte e fonti

Il [regolamento tecnico Slot.it Gruppo C](https://slot.it/wp-content/uploads/2025/10/RT_GrCStd_EN_2025_1.01.pdf) documenta MX16 da 23.000 rpm a 12 V, pignoni Z9/Z10 e pneumatici posteriori 20×10. Questi ordini di grandezza orientano diametro ruota e rapporto di trasmissione; non certificano la somiglianza acustica del risultato. La [nota del produttore Maxon sui motori brushed](https://www.maxongroup.net.au/medias/sys_master/root/8841220947998/brushed-motors-options.pdf) descrive contatto e commutazione meccanica, alla base dei layer di rumore. Entrambe sono fonti tecniche primarie, non sorgenti audio.

- PeriodicWave con ordini 3/6/9 del rotore e ingranamento Z9/Z10, con limitazione di banda nativa Web Audio.
- Sottofondo rotore molto ridotto, nessun minimo da motore termico. Attrito soprattutto rumoroso, componente tonale delle gomme attenuata.
- Pan stereo, attenuazione con distanza, filtro sulle auto lontane e Doppler limitato alla scala della pista. I rivali hanno priorità inferiore al giocatore nel pool collisioni.
- Riflesso breve di 36 ms in galleria. Pioggia esterna a gain 0,007; sotto copertura 0,0022 con low-pass 1200 Hz e raccordo di 150 ms. In pausa è zero.
- Fruscio acqua proporzionale a rainWater.wetnessAt/depthAt, con pista inizialmente asciutta e coperture rispettate. Fallback per tracciati senza il modello.
- Campioni originali molto brevi di plastica, metallo/guida, terra e gomma generati prima della gara. Nessun sub grave artificiale negli incidenti.

## Integrazione e ciclo di vita

Le API prepare(session), toggle(), setVolumes(), update(session, active), event() e beep() restano compatibili. prepare non abilita/riprende l'audio: solo il comando utente toggle riprende AudioContext. Musica, mixer, ducking e score restano presenti.

impact(weight, {pan, material, part}) accetta pan −1…1; material plastic/rail/metal/road/earth; part body/underbody/rubber. Le chiamate main per contatti fra auto rimangono separate. update legge crash.lastContact solo quando serial corrisponde a contacts e avanza durante aggiornamenti attivi continui. Entrare in derailed produce al massimo il piccolo click di sgancio guida. Pausa, lunga interruzione e prepare consumano i vecchi contatti senza riprodurli. snapshot() espone enabled, active, voices, transientVoices, context e layers per il monitor.

Ogni auto riusa quattro oscillatori e un unico trasporto di rumore decorrelato, filtrato su otto layer. I rilasci usano un ramo persistente: **zero nuovi nodi su 600 aggiornamenti con accelerazioni/rilasci ripetuti**. Ogni impatto usa un solo BufferSource monouso con PCM condiviso, massimo quattro transienti contemporanei. Vecchie identità auto vengono fermate e scollegate dietro il loader. Dati PCM condivisi a 48 kHz: circa 0,49 MiB, indipendenti dal numero di auto. Nessun download runtime aggiunto.

## Verifica

14 test in tests/audio.test.js: gesto/resume, preparazione silenziosa e riuso, silenzio a fermo e pausa, pitch e limiti di Nyquist, famiglia Brushless, grafo senza allocazioni nei rilasci, quattro impatti massimi, ricambio identità senza fonti residue, pioggia/film/coperture, risonanze dei materiali e contatti temporali volo→urto→rimbalzo→pausa/restore. Lo spegnimento audio consuma i transienti e cancella i rilasci: nessuna coda di vecchi colpi riparte all'unmute.

Render effettivi con Chrome OfflineAudioContext stereo a 48 kHz, senza GPU o dispositivo audio, musica a zero e volume effetti 0,75. La griglia contiene otto auto. Nessuna normalizzazione del volume, nessun NaN o campione clippato. Fermata iniziale e pausa finale superano rispettivamente i controlli −90 e −70 dBFS. Gli esempi Opus servono al confronto; le misure sono prese dai WAV float originali.

| Scenario 12 s | V40 render CPU | V41 render CPU | V41 picco | Nuovi nodi guida V40 → V41 |
|---|---:|---:|---:|---:|
| solo | 346 ms | 357 ms | -19.7 dBFS | 8 → 2 |
| grid | 1499 ms | 1940 ms | -19.1 dBFS | 64 → 16 |
| events | 256 ms | 284 ms | -17.8 dBFS | 0 → 0 |

I tempi sono diagnostici di rendering offline su questo computer, non frame rate mobile; il sistema poteva eseguire altre verifiche CPU. Il grafo più ricco comporta un costo DSP maggiore nella griglia rispetto alla V40, pur eliminando le creazioni di nodi sui rilasci. Il main thread non sintetizza campioni durante la guida. Nel caso solo i due nuovi nodi sono click guida e contatto fisico; nella griglia sono due eventi per ciascuna auto. Nel caso events gli impatti sono chiamati dal probe fuori da update.

A 4 m/s i picchi principali passano da circa 369/185 Hz a 590/1771 Hz, coerenti con commutazione e pignone del modello. Nel campione urto l'energia spettrale sotto 150 Hz passa da 89.35% a 0.009% (finestra Hann, 32768 campioni). Le percentuali misurano il segnale di prova; non equivalgono a una valutazione percettiva.

**Limite dichiarato:** nessun ascolto umano o percettivo è stato effettuato dall'agente. I file sono stati realmente renderizzati e misurati, ma non viene dichiarata un'identità sonora con una slot reale né una calibrazione su altoparlanti di telefono. Il player permette un confronto diretto all'utente.

## Riprodurre il controllo

Eseguire node --test tests/audio.test.js. Per il render usare PLAYWRIGHT_MODULE=/percorso/playwright/index.mjs node scripts/qa-audio41.mjs after; poi node scripts/analyse-audio41.mjs. I WAV e metadata completi sono scritti in /tmp/slot08-audio41 (configurabile con AUDIO41_OUTPUT). L'analisi comparativa richiede anche i tre render baseline before dello stesso probe sulla V40. I derivati ascoltabili sono esportati dagli stessi WAV con ffmpeg/libopus a 64 kbit/s e ffmpeg/libmp3lame MP3 a 128 kbit/s. Il player mantiene Opus come prima sorgente e MP3 audio/mpeg come fallback; entrambi conservano durata e livello senza normalizzazione. Non servono servizi a pagamento o librerie DSP esterne.
