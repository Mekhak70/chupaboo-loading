import {cakeRecipeAdjustment} from "@/lib/cake-recipe-adjustment";
export const HOLIDAY_MEATS=["CHICKEN","BEEF","LAMB","TURKEY","SALMON"] as const;
export type HolidaySize = "small" | "large";
export function holidayBoxId(meat:string, size:HolidaySize = "small", cookies = false) {
 return `holiday-box-${size === "large" ? "large-" : cookies ? "cookies-" : ""}${meat}`;
}
export function holidayBoxPrice(meat:string, size:HolidaySize = "small"):number {
 if(size !== "small" && size !== "large")throw Error("INVALID_OPTIONS");
 if(!(HOLIDAY_MEATS as readonly string[]).includes(meat))throw Error("INVALID_OPTIONS");
 return (size === "large" ? 13000 : 7000)+cakeRecipeAdjustment("standard",false,{cakeType:"MEAT",selectedAnimal:meat,selectedVegetables:[],creamType:""});
}
