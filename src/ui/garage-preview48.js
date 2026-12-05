import {DEFAULT_APPEARANCE} from '../game/workshop.js';
import {FACTORY_PAINTS} from '../game/factory-colors.js';

// Matches the nine factory colours used by the Blender catalogue. These are
// render-only swatches: previewing a locked car never rewrites a saved garage.
export {FACTORY_PAINTS};
const stockUpgrades={motor:0,grip:0,brake:0,brush:0,gearing:0,diffuser:0};

export function garagePreview(profile,chassis){
 const data=profile.data,active=chassis===data.car,stored=active?data:data.vehicles[chassis];
 return {
  chassis,
  appearance:stored?.appearance?{...stored.appearance}:{...DEFAULT_APPEARANCE,paint:FACTORY_PAINTS[chassis]??FACTORY_PAINTS[0]},
  upgrades:{...stockUpgrades,...stored?.upgrades},
  factory:!stored?.appearance
 };
}

/** Called only by the explicit Use in race action, never by card preview. */
export function activateGaragePreview(profile,chassis){
 if(chassis===profile.data.car||!profile.canDrive(chassis))return false;
 const preview=garagePreview(profile,chassis);
 if(!profile.selectCar(chassis))return false;
 if(preview.factory)profile.equip('paint',preview.appearance.paint);
 return true;
}
