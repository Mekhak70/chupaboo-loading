export function fruitSurcharge(config:{cakeType:string;selectedVegetables:string[]},category="small"):number {
  const premium=new Set(["PEAR","ELDERBERRY","MANGO","STRAWBERRY"]);
  const premiumCount=new Set(config.selectedVegetables.filter(key=>premium.has(key))).size;
  const threePremium=config.selectedVegetables.length===3&&premiumCount===3;
  const premiumPrice=category==="small"?1000:category==="midi"?1500:2000;
  return (premiumCount-(threePremium?1:0))*premiumPrice
    +(config.cakeType==="FRUIT"&&config.selectedVegetables.length===3?500:0);
}
export function cakeRecipeAdjustment(category:string, hasCream:boolean, config:{cakeType:string;selectedAnimal:string;selectedVegetables:string[];creamType:string}):number {
  const meatExtra: Record<string,number> = { CHICKEN: 0, BEEF: 1000, LAMB: 3000, TURKEY: 7000, SALMON: 9000 };
  let adjustment = config.cakeType === "FRUIT" ? -2000 : config.cakeType === "VEGETABLES" ? -1000 : meatExtra[config.selectedAnimal] ?? 0;
  for (const ingredient of config.selectedVegetables) {
    if (["SWEET_POTATO"].includes(ingredient)) adjustment += 2000;
  }
  if (config.cakeType !== "FRUIT" && config.selectedVegetables.length === 3) adjustment += 1000;
  if (hasCream && config.creamType === "PLANTBASEDMILK") adjustment += 3000;
  const divisor = category === "small" ? 3 : category === "midi" ? 2 : 1;
  const roundedAdjustment = Math.round(adjustment / divisor / 500) * 500;
  return roundedAdjustment+fruitSurcharge(config,category);
}
