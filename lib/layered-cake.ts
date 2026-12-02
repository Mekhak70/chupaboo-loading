import { ingredientTotal,parseIngredientPrices,type IngredientPrices, INGREDIENT_KEYS } from "@/lib/ingredient-pricing";
export interface CakeLayerPart {id:string;name:string;image:string;price:number}
export interface CakeLayerRecord {id:string;name:string;image_path:string;price:number}
export const DESIGN_KEYS=["topCream","fullCream","paws","dogPortrait","nameText","bones"] as const;
export type DesignKey=typeof DESIGN_KEYS[number];
export interface CakeDecoration {coating:"NONE"|"TOP"|"FULL";paws:boolean;bones?:boolean;dogPortrait:boolean;customRequest?:string;nameText?:boolean;petName?:string;creamType?:string;fillBetween?:boolean}
export const emptyDecoration=():CakeDecoration=>({coating:"NONE",paws:false,dogPortrait:false});
export interface LayerPricing {one:number;two:number;three:number;additional:number}
export interface LayeredCakeRecords {minLayers:number;maxLayers:number|null;pricing:LayerPricing;ingredientExtras:Record<string,number>;designPrices?:Partial<Record<DesignKey,number>>;layers:CakeLayerRecord[];toppings:CakeLayerRecord[]}
export interface LayeredCakeConfig extends Omit<LayeredCakeRecords,"layers"|"toppings"> {ingredientPrices?:IngredientPrices;layers:CakeLayerPart[];toppings:CakeLayerPart[]}
export interface LayerSelection {layerId:string;cakeType:"MEAT"|"FRUIT"|"VEGETABLES";selectedAnimal:string;selectedVegetables:string[];creamType:string}
export const LAYER_PART_LIMIT=30;
export const LAYER_FRUIT=["APPLE","BANANA","PEAR","ELDERBERRY","STRAWBERRY","MANGO"];
export const LAYER_MEAT=["CHICKEN","BEEF","LAMB","TURKEY","SALMON"];
export const LAYER_VEGETABLES=["POTATO","CARROT","BROCCOLI","PUMPKIN","PEPPER","ZUCCHINI","CAULIFLOWER","SWEET_POTATO","SPINACH","RICE","WHEAT","OATS"];
export const defaultLayerSelection=(layerId:string):LayerSelection=>({layerId,cakeType:"MEAT",selectedAnimal:"CHICKEN",selectedVegetables:["POTATO","CARROT"],creamType:"DAIRY"});
export const emptyLayeredCake=():LayeredCakeRecords=>({minLayers:1,maxLayers:null,pricing:{one:6500,two:11000,three:15000,additional:4000},ingredientExtras:{},layers:[],toppings:[]});
function validMoney(value:unknown):value is number{return typeof value==="number"&&Number.isFinite(value)&&value>=0&&value<=9999999999.99;}
export function validateLayeredRecords(value:unknown):asserts value is LayeredCakeRecords {
  if(!value||typeof value!=="object")throw Error("Լրացրու շերտավոր տորթի կարգավորումները։");
  const config=value as LayeredCakeRecords;
  if(!Number.isSafeInteger(config.minLayers)||config.minLayers<1||(config.maxLayers!==null&&(!Number.isSafeInteger(config.maxLayers)||config.maxLayers<config.minLayers)))throw Error("Ստուգիր շերտերի նվազագույն և առավելագույն քանակները։");
  if(!config.pricing||![config.pricing.one,config.pricing.two,config.pricing.three,config.pricing.additional].every(validMoney))throw Error("Լրացրու շերտերի քանակով հաշվարկվող գները։");
  if(!config.ingredientExtras||typeof config.ingredientExtras!=="object"||Array.isArray(config.ingredientExtras)||Object.entries(config.ingredientExtras).some(([key,price])=>!INGREDIENT_KEYS.includes(key as typeof INGREDIENT_KEYS[number])||!validMoney(price)))throw Error("Ստուգիր բաղադրիչների հավելավճարները։");
  if(config.designPrices&&(typeof config.designPrices!=="object"||Array.isArray(config.designPrices)||Object.entries(config.designPrices).some(([key,price])=>!DESIGN_KEYS.includes(key as DesignKey)||!validMoney(price))))throw Error("Ստուգիր դիզայնի մասերի գները։");
  for(const [name,parts] of [["Շերտեր",config.layers],["Վերևի դիզայններ",config.toppings]] as const){
    if(!Array.isArray(parts)||!parts.length||parts.length>LAYER_PART_LIMIT)throw Error(`${name} բաժնում ավելացրու 1–${LAYER_PART_LIMIT} տարբերակ։`);
    if(new Set(parts.map(part=>part.id)).size!==parts.length)throw Error(`${name} համարները կրկնվում են։`);
    for(const part of parts){if(!part||typeof part.id!=="string"||!part.id||typeof part.name!=="string"||!part.name.trim()||part.name.length>100||typeof part.image_path!=="string"||!part.image_path.startsWith("catalog/")||!validMoney(part.price))throw Error(`${name} բաժնում լրացրու անունը, նկարը և ճիշտ հավելավճարը։`);}
  }
}
export function normalizeLayeredCake(value:unknown,url:(path:string)=>string,prices?:unknown):LayeredCakeConfig {
  validateLayeredRecords(value);return {...value,ingredientPrices:parseIngredientPrices(prices),layers:value.layers.map(part=>({...part,image:url(part.image_path)})),toppings:value.toppings.map(part=>({...part,image:url(part.image_path)}))};
}
export function layerCountPrice(pricing:LayerPricing,count:number){
  if(!Number.isSafeInteger(count)||count<1)throw Error("Շերտերի քանակը սխալ է։");
  return (count===1?Math.round(pricing.one*100):count===2?Math.round(pricing.two*100):Math.round(pricing.three*100)+(count-3)*Math.round(pricing.additional*100))/100;
}
export function validateLayerSelection(config:LayeredCakeConfig,selection:LayerSelection){
  if(!selection||!config.layers.some(part=>part.id===selection.layerId)||!["MEAT","FRUIT","VEGETABLES"].includes(selection.cakeType)||!Array.isArray(selection.selectedVegetables)||selection.selectedVegetables.length<1||selection.selectedVegetables.length>3||new Set(selection.selectedVegetables).size!==selection.selectedVegetables.length||selection.selectedVegetables.some(key=>!(selection.cakeType==="FRUIT"?LAYER_FRUIT:LAYER_VEGETABLES).includes(key))||(selection.cakeType==="MEAT"&&!LAYER_MEAT.includes(selection.selectedAnimal))||!["","DAIRY","PLANTBASEDMILK","PLANTBASED"].includes(selection.creamType))throw Error("Լրացրու յուրաքանչյուր շերտի տեսքն ու բաղադրությունը։");
}
export function layerExtras(config:LayeredCakeConfig,selection:LayerSelection){
  validateLayerSelection(config,selection);
  if(config.ingredientPrices)return ingredientTotal(config.ingredientPrices,selection,!!selection.creamType);
  const keys=[...(selection.cakeType==="MEAT"?[selection.selectedAnimal]:[]),...selection.selectedVegetables,...(selection.creamType?[selection.creamType]:[])];
  return (Math.round(config.layers.find(part=>part.id===selection.layerId)!.price*100)+keys.reduce((sum,key)=>sum+Math.round((config.ingredientExtras[key]??0)*100),0))/100;
}
export function cakeDecorationFeatures(decoration:CakeDecoration){
  return {sideBones:!!decoration.bones,topBones:!!decoration.nameText||decoration.dogPortrait,topRuffles:decoration.coating!=="NONE"};
}
export function commonCreamSelections(selections:LayerSelection[],decoration:CakeDecoration):LayerSelection[]{
  if(decoration.creamType===undefined)return selections;
  if(!["DAIRY","PLANTBASEDMILK","PLANTBASED"].includes(decoration.creamType)||typeof decoration.fillBetween!=="boolean")throw Error("Ընտրիր կրեմի տեսակը։");
  return selections.map((part,index)=>({...part,creamType:decoration.fillBetween&&index<selections.length-1?decoration.creamType!:""}));
}
export function toggleLayerIngredient(selected:string[],key:string){
  return selected.includes(key)?(selected.length>1?selected.filter(value=>value!==key):selected):[...selected.slice(-1),key];
}
export function decorationIsPriced(config:LayeredCakeConfig,decoration:CakeDecoration){
 const keys:DesignKey[]=[...(decoration.coating==="TOP"?["topCream" as const]:decoration.coating==="FULL"?["fullCream" as const]:[]),...(decoration.paws?["paws" as const]:[]),...(decoration.bones?["bones" as const]:[]),...(decoration.dogPortrait?["dogPortrait" as const]:[]),...(decoration.nameText&&!decoration.dogPortrait?["nameText" as const]:[])];
 return keys.every(key=>config.designPrices?.[key]!==undefined);
}
export function decorationPrice(config:LayeredCakeConfig,count:number,decoration:CakeDecoration=emptyDecoration()){
  if(!decoration||!["NONE","TOP","FULL"].includes(decoration.coating)||typeof decoration.paws!=="boolean"||typeof decoration.dogPortrait!=="boolean"||(decoration.customRequest!==undefined&&(typeof decoration.customRequest!=="string"||decoration.customRequest.length>2000)))throw Error("Ստուգիր դիզայնի ընտրությունը։");
  if(decoration.bones!==undefined&&typeof decoration.bones!=="boolean")throw Error("Ստուգիր կողային դիզայնը։");
  if(!decorationIsPriced(config,decoration))throw Error("Դիզայնի ընտրված մասերի գները դեռ չեն հրապարակվել։");
  if(decoration.nameText!==undefined&&typeof decoration.nameText!=="boolean"||decoration.petName!==undefined&&(typeof decoration.petName!=="string"||decoration.petName.length>40))throw Error("Ստուգիր կենդանու անունը։");
  const p=config.designPrices??{};
  return ((decoration.coating==="FULL"?Math.round((p.fullCream??0)*100)*count:decoration.coating==="TOP"?Math.round((p.topCream??0)*100):0)+(decoration.paws?Math.round((p.paws??0)*100):0)+(decoration.bones?Math.round((p.bones??0)*100):0)+(decoration.dogPortrait?Math.round((p.dogPortrait??0)*100):0)+(decoration.nameText&&!decoration.dogPortrait?Math.round((p.nameText??0)*100):0))/100;
}
const noTopping={id:"",name:"",image:"",price:0};
export function layeredCakePrice(config:LayeredCakeConfig,selections:LayerSelection[],toppingId:string,decoration:CakeDecoration=emptyDecoration()):number {
  selections=commonCreamSelections(selections,decoration);
  if(decoration.nameText&&!decoration.petName?.trim())throw Error("Լրացրու կենդանու անունը։");
  if(selections.length<config.minLayers||(config.maxLayers!==null&&selections.length>config.maxLayers))throw Error("Շերտերի քանակը սխալ է։");
  const topping=toppingId?config.toppings.find(part=>part.id===toppingId):noTopping;if(!topping)throw Error("Ընտրիր վերևի դիզայնը։");
  const total=(Math.round((config.ingredientPrices?0:layerCountPrice(config.pricing,selections.length))*100)+selections.reduce((sum,selection)=>sum+Math.round(layerExtras(config,selection)*100),0)+Math.round(topping.price*100)+Math.round(decorationPrice(config,selections.length,decoration)*100))/100;
  if(!Number.isFinite(total)||total>9999999999.99)throw Error("Տորթի գումարը չափազանց մեծ է։");
  return total;
}
export function layeredStartingPrice(config:LayeredCakeConfig):number {
  const ingredientMin=Math.min(...[...LAYER_VEGETABLES,...LAYER_FRUIT].map(key=>(config.ingredientPrices??config.ingredientExtras)[key as keyof IngredientPrices]??0));
  return Math.round(((config.ingredientPrices?0:layerCountPrice(config.pricing,config.minLayers))+((config.ingredientPrices?0:Math.min(...config.layers.map(part=>part.price)))+ingredientMin)*config.minLayers+Math.min(...config.toppings.map(part=>part.price)))*100)/100;
}
export function layeredSnapshot(config:LayeredCakeConfig,selections:LayerSelection[],toppingId:string,decoration:CakeDecoration=emptyDecoration()){
  selections=commonCreamSelections(selections,decoration);
  const price=layeredCakePrice(config,selections,toppingId,decoration);
  return {price,options:{productKind:"LAYERED_CAKE",cakeType:"LAYERED_CAKE",layers:selections.map(selection=>({...config.layers.find(part=>part.id===selection.layerId)!,...selection,selectedAnimal:selection.cakeType==="MEAT"?selection.selectedAnimal:"",selectedVegetables:[...selection.selectedVegetables],extras:layerExtras(config,selection)})),topping:{...(config.toppings.find(part=>part.id===toppingId)??noTopping)},decoration:{...decoration,...cakeDecorationFeatures(decoration)},decorationPrice:decorationPrice(config,selections.length,decoration),customDesignNeedsQuote:!!decoration.customRequest?.trim(),layerBasePrice:config.ingredientPrices?0:layerCountPrice(config.pricing,selections.length)}};
}
