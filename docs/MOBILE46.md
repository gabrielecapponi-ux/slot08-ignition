# Slot 08 — versione 46

Questa versione continua la 45 nel gioco principale. Nove carrozzerie Blender hanno profili e livree differenti, numeri di gara, dettagli propri e una finitura più lucida. Gara, officina e fallback usano gli stessi modelli o viste generate da essi. [Modelli e verifiche](FLEET46.md).

L'auto ora partecipa al normale test di profondità: un ponte o la parte superiore di un avvitamento la nascondono correttamente. È stata rimossa la passata che la disegnava sopra tutto. Il cruscotto superiore occupa una riga di 30 px; la pausa conserva un bersaglio di 44 px. Un sorpasso pulito confermato produce un breve accento ai bordi laterali, senza muovere la camera. [Confronti pixel e accessibilità](VISIBILITY46.md).

La coda ruota più visibilmente sotto gas e si ricompone al rilascio. Una preparazione concentrata sul motore richiede più anticipo e controllo. Il garage mostra spinta, tenuta e freno sia montati sia in anteprima, senza spendere crediti finché non si acquista. Incidenti rapidi e con molta deriva ruotano maggiormente; quelli lenti restano più contenuti. Foglie, graniglia e scaglie di ghiaccio si sollevano soltanto quando le ruote attraversano il deposito corrispondente. [Fisica, misure e limiti](DRIVING46.md).

Arcade richiede sei piste con almeno due stelle e 18 stelle totali per passare al mondo seguente. Il percorso automatico continua a proporre tutte le dieci gare. Acquisti e auto precedentemente guadagnate restano disponibili. [Progressione e migrazione](ARCADE46.md).

Il Giardino Segreto ha un nuovo panorama generato con Higgsfield, con prato, fioriture, pergola e serra. È un ambiente sintetico, non una fotografia di un luogo reale. Il servizio ha rifiutato la richiesta 4096 × 2048 prima della generazione: il master riuscito è realmente **2816 × 1408**, senza ingrandimento artificiale; la copia mobile è 2048 × 1024. Gli altri quattro mondi conservano i master 4K. [Provenienza e hash](../assets/environments46/provenance.json).

Le prove automatiche e grafiche sono raccolte in [QA.md](../QA.md). I controlli browser usano Chrome e la GPU del computer con viewport mobile emulato, non un iPhone fisico. Ultra continua ad adattare la risoluzione fino a 4K e il target fino a 120 fps secondo GPU e display: non è una garanzia di 4K/120 su ogni telefono. Il renderer resta raster PBR e la fisica è un modello arcade di slot car.

Per la copia scaricabile occorre sostituire il vecchio `SLOT08.html` con quello della release 46; una copia salvata sul telefono non si aggiorna automaticamente.
