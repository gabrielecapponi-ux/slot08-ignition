# SLOT08 60.0.0 — riflessi, officina, schermata di gara

## Pista
- L'asfalto dei mondi filmati riflette davvero auto, guardrail, neon e cielo (riflessi in spazio schermo in `lens55.js`), più forti dove la corsia è lucidata e nelle pozze, assenti sui bordi polverosi.
- La finta parete del club non compare più nei mondi filmati; lamiera sotto i giri della morte ridisegnata lungo la pista.

## Garage
- Pedana laccata a specchio, luci da studio, vernice con scaglie metalliche, fari accesi (`studio60.js`).
- Interfaccia a tutto schermo con pannelli di vetro, schede auto fotografate nel garage vero e barre di velocità, spinta e tenuta (`garage60.css`, `assets/garage60/cars.webp`).
- I ricambi sono fotografati dal motore del gioco con le stesse luci; `refine60.js` arrotonda tubi e ruote al momento, senza scaricare nulla in più.

## Gara e comandi
- Posizione grande, tachimetro circolare che cambia colore con scia, turbo e sbandata, mappa e tasti fissi ai bordi (`race60.css`).
- I tasti si illuminano e scendono quando premuti, anche da tastiera; ogni bottone dei menu ha un tocco sonoro e, dove il telefono lo permette, una vibrazione breve.
- L'obiettivo si apre con la velocità e di più col turbo; una vibrazione finissima della camera cresce con l'andatura. Con «riduci movimento» attivo entrambe restano spente.

## Telefono
- Le ruote di ogni avversario sono un solo oggetto (`joinWheels60`).

## Marchi
- I nomi di aziende reali sulle livree sono stati sostituiti con marchi inventati. Le vecchie immagini pre-disegnate (`race-fleet`) nascono dal foglio precedente e lo dichiarano in `atlas.json`.

## Limiti
- Mai provata su un iPhone vero; Safari non offre la vibrazione alle pagine web.

## Caricamenti
- Le tre immagini di attesa sono foto scattate dentro il gioco.
