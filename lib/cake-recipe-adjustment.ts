export function cakeRecipeAdjustment(category:string, hasCream:boolean, config:{cakeType:string;selectedAnimal:string;selectedVegetables:string[];creamType:string}):number {
  const meatExtra: Record<string,number> = { CHICKEN: 0, BEEF: 1000, LAMB: 3000, TURKEY: 7000, SALMON: 9000 };
  let adjustment = config.cakeType === "FRUIT" ? -2000 : config.cakeType === "VEGETABLES" ? -1000 : meatExtra[config.selectedAnimal] ?? 0;
  for (const ingredient of config.selectedVegetables) {
    if (["SWEET_POTATO", "MANGO", "ELDERBERRY"].includes(ingredient)) adjustment += 2000;
  }
  if (config.selectedVegetables.length === 3) adjustment += 1000;
  if (hasCream && config.creamType === "PLANTBASEDMILK") adjustment += 3000;
  const divisor = category === "small" ? 3 : category === "midi" ? 2 : 1;
  const roundedAdjustment = Math.round(adjustment / divisor / 500) * 500;
  return roundedAdjustment;
}
