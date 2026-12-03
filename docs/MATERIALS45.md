# Materiali 45 — carbonio neutro e pigmenti saturi

## Diagnosi

La superficie del circuito combinava un colore già blu (`#293642`, `#202934` sul bagnato), ambiente a intensità 0,88 e clearcoat 1 con rugosità 0,075/0,045. La mappa della rugosità riduceva ulteriormente la rugosità effettiva del rivestimento. Alle angolazioni radenti della camera il cielo occupava quindi gran parte del colore visibile.

La vernice era impostata in più punti: `car-style.js` introduceva metalness 0,29 e ambiente 1,34, poi `Scene3D.modelFor` applicava un secondo insieme di valori. Il pigmento pastello arrivava inoltre a luminosità HSL 0,62. L'illuminazione e la lacca aggiungevano luce bianca a questa base già chiara. Nel Three r180 vendorizzato, il tonemapping Neutral comprime i picchi HDR e li desatura; aumentare ancora luce o luminosità del pigmento accentuava il problema.

## Modifiche ai materiali

`finishCarbon(material,wet)` centralizza la finitura del circuito. Il colore di base è neutro `#494949` asciutto e `#333333` bagnato, metalness 0. La rugosità della base è 0,48/0,31 e quella della resina 0,19/0,11; il rivestimento rimane lucido, con clearcoat 0,86. L'intensità dell'ambiente è 0,23/0,29. La cromaticità dell'HDR viene moderata del 75% solo negli accumulatori di illuminazione ambientale del carbonio, preservando luminanza e direzione: luce diretta, altre superfici e riflessi locali delle auto rimangono intatti. Trama, usura dei pneumatici, normali e binari conservano geometria e texture esistenti.

`finishPaint(material,{environment,rotation})` fornisce un'unica finitura alla carrozzeria: pigmento dielettrico, roughness 0,29, lacca 0,85/0,12, specularIntensity 0,72 e ambiente 0,78. Il collegamento esplicito all'HDR permette l'intensità per materiale anche in r180; l'HDR rimane condiviso e di proprietà del sistema luci. La funzione mantiene le mappe di rilievo, non crea texture e non forza ricompilazioni quando l'ambiente non cambia.

`vividPaint` preserva tonalità e colori neutri, aumenta la saturazione e limita la luminosità HSL a 0,53. Questo riduce la componente bianca delle tinte prima dell'illuminazione. Nessuna emissione viene usata per simulare brillantezza. Template delle auto e finitura dei dettagli usano lo stesso helper; Scene3D integra la finitura finale e il collegamento HDR.

I riflessi locali mantengono lo stesso render target e un singolo proxy unito per auto, con il colore reale delle superfici. Il loro materiale è ora dielettrico con roughness 0,35 per evitare una seconda componente metallica azzurra sopra il pigmento. Non sono stati aggiunti draw call, pass, mappe o letture texture. La moderazione dell'HDR usa solo tre operazioni luminanza/mix sui valori già campionati. La chiave della cache e il callback shader conservano sia la finitura carbonio sia lo specchio locale.

## Verifica

```sh
node --test tests/materials45.test.js tests/road-finish.test.js tests/reflections43.test.js tests/showroom.test.js
PLAYWRIGHT_MODULE=/percorso/playwright/index.js node scripts/qa-materials45.cjs > docs/materials45-latest.json
```

21/21 test mirati passati. Coprono neutralità asciutto/bagnato, relazioni di rugosità, saturazione/tonalità, preservazione dei colori neutri, proprietà e aggiornamento idempotente dell'HDR, mantenimento del rilievo, composizione dei callback/cache shader, colore dei proxy, proiezione e ripristino dello stato del renderer, geometria e framing dei nove modelli.

Verifica Chrome completata su quattro catture asciutto/bagnato e Chase/Rail, senza errori JavaScript o shader. Esempi ispezionati: [carbonio asciutto](materials45-dry.png), [palette e riflessi sul bagnato](materials45-rain-palette.png). I riflessi diretti del sole rimangono brillanti e la pioggia conserva una lieve dominante fredda; non è stata applicata una desaturazione generale dell'immagine.

I [campioni framebuffer](materials45-checks.json) sono medie di patch 9×9 pixel in posizioni fisiche note della pista. Nella stessa posa, il campione a +0,65 m e −0,03 m laterali passa da RGB `6,85 / 20,36 / 30,19` a `15,86 / 18,32 / 20,17`: la differenza fra canale massimo e minimo scende da 23,34 a 4,31. Questo confronto misura la prima iterazione 45 contro la finitura finale (moderazione HDR e rialzo del pigmento neutro), non l'intera release 44 contro 45.

Il probe congela le pose per confrontare i materiali; non misura FPS. La fluidità del gioco e gli ambienti definitivi sono verificati separatamente nel report generale della release.
