import {holidayBoxPrice} from "@/lib/holiday-box";
import { normalizeCake,calculateCatalogCakePrice,calculateCatalogDonutBoxPrice,type CakeConfiguration } from "@/lib/cake-config";
import { normalizeLayeredCake,layeredSnapshot,LAYER_MEAT,LAYER_FRUIT,LAYER_VEGETABLES,type LayerSelection } from "@/lib/layered-cake";
import { checkoutUnitPrice } from "@/lib/finance";
// Reprice catalog lines on the server; no caller-supplied amount or exchange rate.
function validateRecipe(piece:CakeConfiguration,cake:ReturnType<typeof normalizeCake>,donut=false){
 if(!piece||!["MEAT","FRUIT","VEGETABLES"].includes(piece.cakeType))throw Error("INVALID_OPTIONS");
 const produce=piece.cakeType==="FRUIT"?LAYER_FRUIT:LAYER_VEGETABLES;
 if(!Array.isArray(piece.selectedVegetables)||piece.selectedVegetables.length<1||piece.selectedVegetables.length>3||new Set(piece.selectedVegetables).size!==piece.selectedVegetables.length||piece.selectedVegetables.some(v=>!produce.includes(v)))throw Error("INVALID_OPTIONS");
 if(piece.cakeType==="MEAT"&&!LAYER_MEAT.includes(piece.selectedAnimal))throw Error("INVALID_OPTIONS");
 if(cake.cream&&!["DAIRY","PLANTBASED","PLANTBASEDMILK"].includes(piece.creamType))throw Error("INVALID_OPTIONS");
 if(!donut&&!cake.designs.includes(piece.designType as Exclude<CakeConfiguration['designType'],''>))throw Error("INVALID_OPTIONS");
}
export function priceGiftCart(rows:Record<string,unknown>[],items:Record<string,unknown>[]){
 const base=items.map(item=>{
  const row=rows.find(row=>row.id===item.id);if(!row||!row.is_active)throw Error("CATALOG_CHANGED");
  const qty=Number(item.quantity);if(!Number.isSafeInteger(qty)||qty<1||qty>10000)throw Error("INVALID_QUANTITY");
  const options=(item.options||{}) as Record<string,unknown>;let price=Number(row.price);
  if(row.section==="cake"){
   const cake=normalizeCake(row,p=>p);
   if(cake.productKind==="LAYERED_CAKE"){
    if(!Array.isArray(options.layers))throw Error("INVALID_OPTIONS");
    const layers=options.layers.map((p:Record<string,unknown>)=>({...p,layerId:p.layerId||p.id})) as LayerSelection[];
    price=layeredSnapshot(normalizeLayeredCake(row.layer_config,p=>p,row.ingredient_prices,true),layers,"",options.decoration as Parameters<typeof layeredSnapshot>[3]).price;
   }else if(cake.productKind==="DONUT_BOX"){
    if(!Array.isArray(options.donuts))throw Error("INVALID_OPTIONS");
    options.donuts.forEach(piece=>validateRecipe(piece as CakeConfiguration,cake,true));
    price=calculateCatalogDonutBoxPrice(cake,options.donuts as CakeConfiguration[],String(options.designType||"") as CakeConfiguration["designType"]);
   }else {validateRecipe(options as unknown as CakeConfiguration,cake);price=calculateCatalogCakePrice(cake,options as unknown as CakeConfiguration);}
  }
  if(row.section==="holiday-box"){
   const size=options.holidaySize;
   if(size!==undefined && size!=="small" && size!=="large")throw Error("INVALID_OPTIONS");
   price=holidayBoxPrice(String(options.selectedAnimal),size);
  }
  else if(options.holidayBox===true){if(row.section!=="available"||!String(row.ingredients).startsWith("holiday-box:"))throw Error("INVALID_OPTIONS");price=holidayBoxPrice(String(options.selectedAnimal))/4;}
  else if(row.section==="available"){if(options.designType==="CUSTOM_PHOTO")price+=5000;if(options.creamType==="PLANTBASEDMILK")price+=row.cake_size==="MINI"?1000:2000;}
  if(!Number.isFinite(price)||price<0)throw Error("INVALID_PRICE");
  return {...item,id:item.id,name:String(row.name),price,quantity:qty,section:row.section};
 });
 const cakePrice=base.find(item=>item.section==="cake")?.price||0,discount=cakePrice>=20000?15:cakePrice>=15000?10:0;
 const result=base.map(({section,...item})=>({...item,price:checkoutUnitPrice(item.price,section!=="cake"?discount:0)}));
 return {items:result,total:Math.floor(result.reduce((n,item)=>n+item.price*item.quantity,0))};
}
