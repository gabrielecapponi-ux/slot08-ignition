# Ripartenza completa51

La revisione51 applica la richiesta di ripartire da zero: risultati, crediti, vetture sbloccate, ricambi acquistati, mescole, assetti, record, sfide e sviluppo degli avversari. Si parte con GT-08Club di serie nella Cameretta Turbo. Le regole di accesso restano18stelle e almeno6piste con2stelle prima del mondo successivo.

Prima di scrivere il nuovo profilo, il gioco conserva il precedente JSON nella chiave locale **`slot08.before-restart51`**. La copia non viene sovrascritta dai riavvii successivi. Il marcatore `restartRevision:51` evita di azzerare nuovamente acquisti e progressi della nuova partita. Se scrivere la copia o il nuovo profilo fallisce, lo stato precedente resta attivo e il caricamento propone di riprovare.

Questa copia esiste nello stesso browser/origine del vecchio salvataggio: il sito GitHub e il file HTML scaricato hanno archivi separati. Non è un backup remoto. Il progetto conserva le precedenti release.

La nuova visuale iniziale è Drone, salvata anche per il riavvio successivo; una scelta manuale successiva rimane valida. Record51 separati dai precedenti per le nuove forze di contatto, salti e mescole.

Prove: `tests/restart51.test.js` copre azzeramento completo, copia esatta, idempotenza, errori di storage e ripetizione, proprietà dei componenti e persistenza delle gomme. Il controllo browser `scripts/qa-career51.cjs` verifica prima un profilo50 azzerato e la copia conservata; soltanto dopo inserisce una fixture dichiarata per visitare tutti i mondi e selezionare tutte le vetture.
