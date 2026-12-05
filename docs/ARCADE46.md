# Licenze Arcade — versione 46

Per aprire il mondo successivo occorrono entrambe le condizioni: **sei piste diverse con almeno due stelle** e **18 stelle totali** nello stesso mondo. Il totale usa il miglior risultato di ciascuna pista: ripetere una vittoria non moltiplica le stelle. Sei vittorie da tre stelle bastano; sei risultati da due stelle richiedono altre gare o miglioramenti. Le avventure libere dalla home restano immediatamente accessibili.

La continuazione automatica segue tutte le dieci gare del mondo in ordine. Il selettore permette di entrare nel mondo successivo quando la licenza è conquistata. Una tappa da meno di due stelle viene riproposta; alla fine di un mondo senza licenza si ritorna a una tappa da migliorare. I cento identificatori sono invariati: i risultati vecchi non si spostano su altre piste.

I salvataggi precedenti conservano stelle, crediti, ricambi e vetture conquistate con la vecchia soglia. Il percorso viene ricalcolato con i nuovi requisiti; una vettura già guadagnata resta utilizzabile anche se la relativa licenza va completata. La migrazione si salva una sola volta. I nuovi account non ricevono sblocchi secondo le vecchie regole al riavvio.

La fisica modificata usa il prefisso `physics46:` per i nuovi record: i tempi precedenti rimangono nel salvataggio senza essere confrontati con quelli del nuovo modello di guida. Gli avversari conservano lo sviluppo progressivo della campagna e usano gli stessi coefficienti di gomme, freno, motore e deriva del giocatore.

Verifica: `tests/progression46.test.js` controlla separatamente numero di piste e punteggio in tutti i mondi, l'impossibilità di accumulare stelle ripetendo lo stesso evento, l'ordine dei cento eventi e la migrazione senza perdita degli acquisti. `tests/club.test.js` percorre le cento gare per tre giri con il pilota assistito; tutti i percorsi sono completabili. La prova non certifica che un giocatore umano vinca ogni gara con una vettura di serie.
