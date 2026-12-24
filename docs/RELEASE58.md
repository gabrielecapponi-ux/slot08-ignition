# SLOT 08 — versione 58.0.0

Stato: pubblicata il 24/12/2026.

## Piste
- Ottanta circuiti di carriera ridisegnati (`src/track/career58.js`): giri della morte fino a quattro di fila, avvitamenti singoli e multipli, tratti a testa in giù, salti, gobbe, spirali, tornanti a gomito, esse, scale e saette. La difficoltà cresce dalla prima all'ottantesima.
- L'entrata e l'uscita di ogni anello corrono affiancate: prima le due strade si tagliavano.
- Troppo lenti in cima all'anello si cade. Dopo due cadute di fila i magneti tengono, così nessuno resta bloccato.
- I record della carriera ripartono (chiave `career58`), perché le piste sono diverse. Stelle, punti, crediti, auto e potenziamenti restano.

## Spettacolo
- Negli anelli e negli avvitamenti la telecamera viaggia con l'auto e gira con la strada. Con «riduci movimento» l'orizzonte resta fermo.
- Torri, dorsali e cerchi in acciaio con luci reggono le acrobazie (`src/render/stunts58.js`).
- Ogni acrobazia riuscita vale punti, energia per il potere e il suo nome a schermo; paga una volta per giro.

## Icone
- Una sola famiglia disegnata da zero (`src/ui/icons.js`): comandi, officina, poteri, stelle, coppe. Tolti 35 vecchi disegni dal foglio di stile e i simboli di testo.

## Correzioni dalla revisione
- L'edizione offline (`SLOT08.html`) non partiva più dalla 57.0.1.
- L'aggiornamento automatico non può interrompere una gara appena avviata e conserva i parametri del link; `version.json` entra nella build.
- L'officina non si apre più inclinata dopo una pausa a testa in giù.
- Lo scudo non si spreca in cima all'anello.
- Meno lavoro per fotogramma: automazioni audio ripetute, copie delle auto, elenchi ricreati.

## Limiti
- Non provata su un iPhone vero.
