# Superfici e riflessi · 43

La pista conserva il modello Blender del carbonio, con intreccio ripetuto a scala fisica più fine, normal map mipmapped meno aggressiva e resina più liscia. Il fondo antracite ha una tonalità fredda; vernici, livree e segnaletica conservano i propri colori. La vernice aumenta la saturazione mantenendo la tinta scelta: bianchi e neri restano neutri. Clearcoat e riflessi HDR producono la brillantezza, senza rendere la carrozzeria emissiva.

## Riflessi delle auto

Il riflesso ora contiene le geometrie e i colori delle auto effettivamente montate. Ogni vettura ha una copia unita in un solo mesh per il passaggio riflesso, comprese le forme dei ricambi visibili. Non viene ridisegnato l'intero ambiente. La camera riflessa usa il piano locale della pista sotto il giocatore, tenendo conto di inclinazione, pendenza e proiezione della camera principale.

Il passaggio usa un render target con lato lungo di 512 px su mobile e 768 px su desktop; in verticale 390 × 844 il target è 237 × 512. La finitura della pista miscela il risultato prima del tone mapping, con sfumatura sulla distanza, controllo della quota e attenuazione della resina. Sul bagnato il contributo è più forte. Un lieve filtraggio ammorbidisce i bordi.

Si tratta di una riflessione planare locale: il filtro di quota evita di riflettere auto da un piano diverso di un ponte. Nei loop il contributo si attenua fino a spegnersi prima che il piano locale diventi inadatto. Le riflessioni dell'ambiente restano attive. I profili Gara fluida e Fluidità omettono questo passaggio per ridurre il lavoro. Il fallback Canvas2D mantiene la sua resa compatibile.

Il meccanismo segue la proiezione di una camera riflessa descritta da [Three.js Reflector](https://threejs.org/docs/pages/Reflector.html), adattata al renderer r180 incluso e limitata alle auto. Le superfici usano il [clearcoat PBR](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) già disponibile nella versione inclusa.

## Verifiche

- Geometria riflessa uguale a quella della vettura, esclusa la decal dell'ombra, con un solo mesh per auto e senza modificare gli asset originali.
- Camera specchiata rispetto al piano, proiezione asimmetrica conservata e ripristino dello stato del renderer anche in caso di errore.
- Spegnimento del riflesso locale sui loop e rilascio delle risorse.
- Pigmenti più saturi senza cambio di tinta; bianchi e neri conservati.
- Prova Chrome con otto auto: 22.242 pixel non trasparenti nel target di riflessione 237 × 512, tutte le otto copie presenti, nessun errore shader o JavaScript. Questo è un controllo visivo e funzionale, non un benchmark di fluidità.

I test della preparazione WebGL e delle finiture preesistenti restano verdi. Le misure finali di prestazioni e distribuzione sono nel report generale della release.
