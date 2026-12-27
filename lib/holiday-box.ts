import {cakeRecipeAdjustment} from "@/lib/cake-recipe-adjustment";
export const HOLIDAY_MEATS=["CHICKEN","BEEF","LAMB","TURKEY","SALMON"] as const;
/** A four-treat box uses the existing standard-size meat premiums once per box. */
export function holidayBoxPrice(meat:string):number {
 if(!(HOLIDAY_MEATS as readonly string[]).includes(meat))throw Error("INVALID_OPTIONS");
 return 7000+cakeRecipeAdjustment("standard",false,{cakeType:"MEAT",selectedAnimal:meat,selectedVegetables:[],creamType:""});
}
