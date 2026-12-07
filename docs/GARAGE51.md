# Officina 51

La nuova pagina **Ricambi** mostra un sistema alla volta: motore, magnete, freno, contatti, rapporti, fondo e gomme. Anteprima gratuita, effetto sullo stesso assetto usato in gara, prezzo e indicazione di quanto manca. Il pulsante **Vedi auto** rimette il componente nel contesto della vettura selezionata.

La progressione meccanica ora ha **sei acquisti per sistema**, corrispondenti ai livelli fisici5/10/15/20/25/30. Sono sostituzioni di architettura: ciascun acquisto cambia modello. Il ricambio di serie è incluso: **42 modelli meccanici**, esportati e reimportati in Blender5.2.1, più **6 mescole**. Le architetture precedenti intermedie restano disponibili per configurazioni AI e salvataggi storici, ma non costituiscono acquisti identici ripetuti. Il kit51 aggiunge463.138byte compressi, condivisi tra gara e officina.

I componenti inferiori già posseduti si rimontano gratis: un motore meno potente può essere una scelta utile con freni e gomme di serie. La prossima spesa dipende dal livello più alto già acquistato. Una nuova vettura si sblocca di serie, senza ereditare gratuitamente lo sviluppo della precedente.

La scheda Motore conserva gli assetti gratuiti **Bilanciato**, **Sprint** (+4,5% spinta, −1,5% tenuta) ed **Endurance** (+6% freno, −2% velocità). I pulsanti si abilitano con un motore realmente montato di livello20 o superiore; una semplice anteprima non li sblocca. Scelta e stato premuto persistono per vettura. Rimontando un motore inferiore si usa temporaneamente Bilanciato. `tests/garage-tuning51.test.js` verifica blocco, rimontaggio, salvataggio senza spesa e coefficienti effettivi della griglia tramite il percorso `Workshop.applySetup`.

## Mescole

| Mescola | Asciutto | Bagnato | Rotolamento | Prezzo |
|---|---:|---:|---:|---:|
| Stradale | 1,00 | 1,00 | 1,00 | Serie |
| Slick morbida | 1,14 | 0,80 | 1,07 | 90CR |
| Silicone | 1,10 | 0,90 | 1,04 | 160CR |
| Endurance | 1,06 | 1,02 | 0,96 | 210CR |
| Intermedia | 1,02 | 1,18 | 1,06 | 270CR |
| Pioggia | 0,96 | 1,30 | 1,10 | 330CR |

Sono coefficienti di bilanciamento arcade relativi alla serie, non misure sperimentali di gomme reali. Un coefficiente di rotolamento maggiore significa più resistenza. La fisica e la previsione della velocità AI leggono la stessa definizione. Le gomme bagnato hanno scanalature geometriche, non soltanto un colore diverso; cinque sostituzioni conservano diametro, larghezza e centro effettivi delle ruote di tutte nove le scocche. Il modello di serie mantiene i suoi pneumatici originali.

## Produzione e verifiche

- Sorgente: `blender/workshop51.py`; master `assets/workshop51/workshop51.blend`;48modelli in `parts.glb.gz` con manifest e hash.
- `workshop51_preview.py` renderizza il catalogo dei48oggetti reimportati. Il catalogo è anche il riferimento esatto quando il browser non riesce a creare la macro; le anteprime ordinarie usano la geometria caricata con profondità e ombreggiatura.
- Test: ciascuna architettura produce un'immagine non vuota e diversa dalla precedente; tutte le sei mescole sono distinguibili;45installazioni su9vetture mantengono gli ingombri entro0,02mm e ruotano senza modificare i buffer sorgente.
- `scripts/qa-workshop51.cjs` controlla acquisto, anteprima gratuita, rimontaggio inferiore/superiore, persistenza, sei mescole e12layout. Crediti iniziali5000 esplicitamente inseriti dalla prova, non dal gioco.

Il rinnovo grafico usa font di sistema, icone vettoriali distinte e superfici di anteprima chiare. Il gioco resta un renderer raster con asset di dimensioni contenute per mobile; non equivale a una scansione fotografica dei singoli pezzi.
