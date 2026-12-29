#!/bin/bash
# cars63.sh <folder with integral fleet-N.glb>: from the untouched bodies to
# everything the game loads. Under a minute; wear and previews follow apart.
set -e; cd "$(dirname "$0")/../.."; IN="$1"; OUT="$IN/../cars"; mkdir -p "$OUT/mobile-fleet" assets/cars63/wear
one(){ i=$1; if [ "$i" = 2 ] || [ "$i" = 7 ]; then cp "$IN/fleet-$i.glb" "$OUT/fleet-$i.glb"; gzip -9nc "$OUT/fleet-$i.glb" > "$OUT/fleet-$i.glb.gz"; cp "$OUT/fleet-$i.glb.gz" "$OUT/mobile-fleet/"
 else node scripts/art/lighten63.mjs "$IN/fleet-$i.glb" "$OUT/mobile-fleet/fleet-$i.glb" phone | cut -c1-60; node scripts/art/lighten63.mjs "$IN/fleet-$i.glb" "$OUT/fleet-$i.glb" full | cut -c1-60
  python3 scripts/art/quantize-fleet50.py "$OUT/mobile-fleet/fleet-$i.glb" "$OUT/fleet-$i.glb" > /dev/null; fi
 cp "$OUT/fleet-$i.glb" assets/; cp "$OUT/fleet-$i.glb.gz" assets/cars63/; cp "$OUT/mobile-fleet/fleet-$i.glb.gz" assets/mobile-fleet/; }
for g in "0 1 2 3" "4 5 7" "6 8"; do for i in $g; do one $i & done; wait; done
node scripts/art/fleet50-metadata.mjs "$OUT" > /dev/null; node scripts/art/export-livery48.mjs "$OUT" > /dev/null
cp "$OUT"/liveries48/*.json assets/fleet50/liveries48/; echo "auto montate"
