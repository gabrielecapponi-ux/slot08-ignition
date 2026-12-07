// Six physical replacements. Runtime force levels remain 0..30 so the same
// physics and opponent tuning are used; a purchase always changes architecture.
export const UPGRADE_STAGES51=Object.freeze([0,5,10,15,20,25,30]);
export const STAGE_PRICES51=Object.freeze([100,230,460,800,1250,1800]);
export const upgradeStage51=level=>Math.max(0,UPGRADE_STAGES51.findLastIndex(n=>n<=Math.min(30,Math.max(0,Number(level)||0))));
export const nextUpgrade51=level=>UPGRADE_STAGES51.find(n=>n>Math.max(0,Number(level)||0))??30;
export const upgradePrice51=level=>level>=30?Infinity:STAGE_PRICES51[upgradeStage51(level)];
