# SLOT 08 — versione 59.0.0

Stato: pubblicata il 26 dicembre 2026.

## Oggetti in alta definizione
- Sessanta oggetti rifatti per spiaggia, orbita, fondale, sala giochi, paddock e galeone: 20.000–22.000 triangoli e texture da 1536 px ciascuno sul computer, 6.000–7.000 triangoli e 512 px sul telefono.
- Ogni modello nasce da una foto generata e da una ricostruzione 3D (Higgsfield), poi viene misurato, orientato e impacchettato in Blender: `scripts/art/package-worlds59.py`. Un solo materiale per mondo.
- Le posizioni a bordo pista usano le misure dei nuovi oggetti: nessuno tocca la strada nei sessanta circuiti.

## Animazioni
- Otto creature e velivoli animati in Blender con dodici pose (`scripts/art/living59.py`): gabbiani, farfalle, pesci, tartaruga, biplano, drone, satellite. Volano e nuotano lontano dalla strada, si fermano in pausa e con «riduci movimento».
- After Effects: sigla d'apertura dentro il primo caricamento e scia di luci dietro ogni caricamento (`assets/motion59`). Nessuna attesa in più.

## Luce e materiali
- Meno pellicola e più luce: bordi meno scuri, grana ridotta, colori più pieni, cieli più luminosi in tutti i mondi.
- Vernice delle auto più pulita e riflettente. Il numero sul tetto si legge da dietro.
- Guardrail in acciaio zincato con terminali chiusi; sotto della pista in lamiera nervata; corsia box e bordi in asfalto vero; prato più fitto; fondale di sabbia; neon nella sala giochi.

## Limiti
- Non provata su un iPhone vero.
