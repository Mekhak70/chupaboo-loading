import { cakeRecipeAdjustment } from "@/lib/cake-recipe-adjustment";
import { ingredientTotal,parseIngredientPrices,type IngredientPrices, INGREDIENT_KEYS } from "@/lib/ingredient-pricing";
export interface CakeLayerPart {id:string;name:string;image:string;price:number}
export interface CakeLayerRecord {id:string;name:string;image_path:string;price:number}
export const DESIGN_KEYS=["topCream","fullCream","christmasTree","sideSeasonal","paws","dogPortrait","dogTopper","nameText","bones","GARLAND","CONFETTI","RUFFLES","SHELLS","ROPE","LEAVES","WAVE","BEADS","DROPS","SWAG"] as const;
export type DesignKey=typeof DESIGN_KEYS[number];
export const CAKE_PATTERNS=["NONE","BEADS","SWAG"] as const;
export const PATTERN_COLORS=[{id:"AUTO",value:""},{id:"WHITE",value:"#fffaf0"},{id:"LILAC",value:"#d0b9e1"},{id:"ROSE",value:"#efc2d0"},{id:"SAGE",value:"#b5d6bc"},{id:"BERRY",value:"#edafb6"},{id:"GOLD",value:"#f7e198"},{id:"BLUE",value:"#b0cfed"}] as const;
export const DAIRY_COLORS=[{id:"WHITE",value:"#ffffff"},{id:"LILAC",value:"#eee6f7"},{id:"GOLD",value:"#fff5d6"},{id:"BERRY",value:"#f8e2e4"},{id:"ROSE",value:"#fbe8f0"},{id:"BLUE",value:"#e4f0fb"},{id:"SAGE",value:"#e5f2e5"}] as const;
export type PatternColor=typeof PATTERN_COLORS[number]["id"];
export function cakeLayerDiameter(index:number,base=210,count=3){return index<(count===2?1:count===5?3:2)?base:Math.round(base*.82);}
export type CakePattern=typeof CAKE_PATTERNS[number]|"SHELLS"|"RUFFLES"|"GARLAND"|"CONFETTI"|"ROPE"|"LEAVES"|"WAVE"|"DROPS"|"SWAG";
export interface CakeDecoration {creamColor?:typeof DAIRY_COLORS[number]["id"];seasonal?:"NONE"|"SNOWFLAKES"|"TREES"|"HEARTS";pattern?:CakePattern;patternColor?:PatternColor;size?:"MIDI"|"STANDARD";coating:"NONE"|"TOP"|"FULL";paws:boolean;bones?:boolean;dogPortrait:boolean;dogTopper?:boolean;christmasTree?:boolean;customRequest?:string;nameText?:boolean;petName?:string;creamType?:string;fillBetween?:boolean}
export const emptyDecoration=():CakeDecoration=>({coating:"NONE",paws:false,dogPortrait:false});
export interface LayerPricing {one:number;two:number;three:number;additional:number}
export interface LayeredCakeRecords {startingPrice?:number;minLayers:number;maxLayers:number|null;pricing:LayerPricing;ingredientExtras:Record<string,number>;designPrices?:Partial<Record<DesignKey,number>>;layers:CakeLayerRecord[];toppings:CakeLayerRecord[];examples?:CakeLayerRecord[]}
export interface LayeredCakeConfig extends Omit<LayeredCakeRecords,"layers"|"toppings"|"examples"> {catalogPricing?:boolean;ingredientPrices?:IngredientPrices;layers:CakeLayerPart[];toppings:CakeLayerPart[];examples?:CakeLayerPart[]}
export interface LayerSelection {layerId:string;cakeType:"MEAT"|"FRUIT"|"VEGETABLES";selectedAnimal:string;selectedVegetables:string[];creamType:string}
// Blend ingredient pigments into a smooth, texture-free illustration.
export function layerRecipeColors(recipe?:LayerSelection){
 const pigments:Record<string,string>={CHICKEN:"e8c87b",BEEF:"ad775d",LAMB:"ba876d",TURKEY:"dec29a",SALMON:"efb08a",POTATO:"f1db9b",CARROT:"eead60",BROCCOLI:"8eac71",PUMPKIN:"e9b45e",PEPPER:"d99470",ZUCCHINI:"bfd198",CAULIFLOWER:"eee2b9",SWEET_POTATO:"dfa16b",SPINACH:"779761",RICE:"f1e6bc",WHEAT:"c6a775",OATS:"dac49b",APPLE:"dfcf8e",BANANA:"f0d37b",PEAR:"d8d79b",ELDERBERRY:"aa7b9e",STRAWBERRY:"dc9b9c",MANGO:"efbd64"};
 const keys=recipe?[...(recipe.cakeType==="MEAT"?[recipe.selectedAnimal,recipe.selectedAnimal]:[]),...recipe.selectedVegetables]:[];
 const colors=keys.map(key=>pigments[key]).filter(Boolean);
 if(!colors.length)return {side:"#eac34c",top:"#ffdf4e"};
 const channels=[0,2,4].map(offset=>Math.round(colors.reduce((sum,c)=>sum+parseInt(c.slice(offset,offset+2),16),0)/colors.length));
 const hex=(light:number)=>"#"+channels.map(c=>Math.min(255,Math.round(c+(255-c)*light)).toString(16).padStart(2,"0")).join("");
 return {side:hex(0),top:hex(.17)};
}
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
  if(config.startingPrice!==undefined&&!validMoney(config.startingPrice))throw Error("Ստուգիր քարտում ցուցադրվող գինը։");
  if(!Number.isSafeInteger(config.minLayers)||config.minLayers<1||(config.maxLayers!==null&&(!Number.isSafeInteger(config.maxLayers)||config.maxLayers<config.minLayers)))throw Error("Ստուգիր շերտերի նվազագույն և առավելագույն քանակները։");
  if(!config.pricing||![config.pricing.one,config.pricing.two,config.pricing.three,config.pricing.additional].every(validMoney))throw Error("Լրացրու շերտերի քանակով հաշվարկվող գները։");
  if(!config.ingredientExtras||typeof config.ingredientExtras!=="object"||Array.isArray(config.ingredientExtras)||Object.entries(config.ingredientExtras).some(([key,price])=>!INGREDIENT_KEYS.includes(key as typeof INGREDIENT_KEYS[number])||!validMoney(price)))throw Error("Ստուգիր բաղադրիչների հավելավճարները։");
  if(config.designPrices&&(typeof config.designPrices!=="object"||Array.isArray(config.designPrices)||Object.entries(config.designPrices).some(([key,price])=>!DESIGN_KEYS.includes(key as DesignKey)||!validMoney(price))))throw Error("Ստուգիր դիզայնի մասերի գները։");
  if(config.examples!==undefined&&(!Array.isArray(config.examples)||config.examples.length>LAYER_PART_LIMIT||new Set(config.examples.map(p=>p?.id)).size!==config.examples.length||config.examples.some(p=>!p||typeof p.id!=="string"||!p.id||typeof p.name!=="string"||!p.name.trim()||p.name.length>100||typeof p.image_path!=="string"||!p.image_path.startsWith("catalog/")||!validMoney(p.price))))throw Error("Ստուգիր տորթերի օրինակների անուններն ու նկարները։");
  for(const [name,parts] of [["Շերտեր",config.layers],["Վերևի դիզայններ",config.toppings]] as const){
    if(!Array.isArray(parts)||!parts.length||parts.length>LAYER_PART_LIMIT)throw Error(`${name} բաժնում ավելացրու 1–${LAYER_PART_LIMIT} տարբերակ։`);
    if(new Set(parts.map(part=>part.id)).size!==parts.length)throw Error(`${name} համարները կրկնվում են։`);
    for(const part of parts){if(!part||typeof part.id!=="string"||!part.id||typeof part.name!=="string"||!part.name.trim()||part.name.length>100||typeof part.image_path!=="string"||!part.image_path.startsWith("catalog/")||!validMoney(part.price))throw Error(`${name} բաժնում լրացրու անունը, նկարը և ճիշտ հավելավճարը։`);}
  }
}
export function normalizeLayeredCake(value:unknown,url:(path:string)=>string,prices?:unknown,catalogPricing=false):LayeredCakeConfig {
  validateLayeredRecords(value);return {...value,...(catalogPricing?{minLayers:2,maxLayers:5}:{}),catalogPricing,ingredientPrices:parseIngredientPrices(prices),examples:(value.examples??[]).map(part=>({...part,image:url(part.image_path)})),layers:value.layers.map(part=>({...part,image:url(part.image_path)})),toppings:value.toppings.map(part=>({...part,image:url(part.image_path)}))};
}
export function layerCountPrice(pricing:LayerPricing,count:number){
  if(!Number.isSafeInteger(count)||count<1)throw Error("Շերտերի քանակը սխալ է։");
  return (count===1?Math.round(pricing.one*100):count===2?Math.round(pricing.two*100):Math.round(pricing.three*100)+(count-3)*Math.round(pricing.additional*100))/100;
}
export function validateLayerSelection(config:LayeredCakeConfig,selection:LayerSelection){
  if(!selection||!config.layers.some(part=>part.id===selection.layerId)||!["MEAT","FRUIT","VEGETABLES"].includes(selection.cakeType)||!Array.isArray(selection.selectedVegetables)||selection.selectedVegetables.length<1||selection.selectedVegetables.length>3||new Set(selection.selectedVegetables).size!==selection.selectedVegetables.length||selection.selectedVegetables.some(key=>!(selection.cakeType==="FRUIT"?LAYER_FRUIT:LAYER_VEGETABLES).includes(key))||(selection.cakeType==="MEAT"&&!LAYER_MEAT.includes(selection.selectedAnimal))||!["","DAIRY","PLANTBASEDMILK","PLANTBASED"].includes(selection.creamType))throw Error("Լրացրու յուրաքանչյուր շերտի տեսքն ու բաղադրությունը։");
}
export function layerExtras(config:LayeredCakeConfig,selection:LayerSelection,size:"MIDI"|"STANDARD"="STANDARD",index=0){
  validateLayerSelection(config,selection);
  if(config.catalogPricing){
    if(!Number.isSafeInteger(index)||index<0||index>4)throw Error("Շերտերի քանակը սխալ է։");
    const base=(size==="STANDARD"?5000:3000)-500*Math.min(index,2);
    const adjustment=config.ingredientPrices
      ?(ingredientTotal(config.ingredientPrices,selection,!!selection.creamType)-ingredientTotal(config.ingredientPrices,{...defaultLayerSelection(selection.layerId),creamType:""},false))*(size==="MIDI"?.5:1)
      :(size==="MIDI"&&selection.creamType?2300:0)+cakeRecipeAdjustment(size==="MIDI"?"midi":"standart",!!selection.creamType,selection);
    return Math.round(Math.max(0,base+adjustment)*100)/100;
  }
  if(config.ingredientPrices)return Math.round(ingredientTotal(config.ingredientPrices,selection,!!selection.creamType)*(size==="MIDI"?.5:1)*100)/100;
  const keys=[...(selection.cakeType==="MEAT"?[selection.selectedAnimal]:[]),...selection.selectedVegetables,...(selection.creamType?[selection.creamType]:[])];
  return (Math.round(config.layers.find(part=>part.id===selection.layerId)!.price*100)+keys.reduce((sum,key)=>sum+Math.round((config.ingredientExtras[key]??0)*100),0))/100;
}
export function cakeDecorationFeatures(decoration:CakeDecoration){
  return {sideBones:!!decoration.bones,topBones:!!decoration.nameText||decoration.dogPortrait||!!decoration.dogTopper,topRuffles:decoration.coating!=="NONE"};
}
export function commonCreamSelections(selections:LayerSelection[],decoration:CakeDecoration):LayerSelection[]{
  if(decoration.creamType===undefined)return selections;
  if(!["DAIRY","PLANTBASEDMILK","PLANTBASED"].includes(decoration.creamType)||typeof decoration.fillBetween!=="boolean")throw Error("Ընտրիր կրեմի տեսակը։");
  return selections.map((part,index)=>({...part,creamType:decoration.fillBetween&&index<selections.length-1?decoration.creamType!:""}));
}
export function toggleLayerIngredient(selected:string[],key:string){
  return selected.includes(key)?(selected.length>1?selected.filter(value=>value!==key):selected):[...selected.slice(-1),key];
}
// Coating is a flat surcharge for the whole cake, based on the cream type.
export function layeredDesignPrices(config:LayeredCakeConfig,decoration:CakeDecoration){
  return {...(config.catalogPricing?{topCream:1000,fullCream:1000,nameText:0,dogPortrait:5000,dogTopper:3000,GARLAND:0,CONFETTI:0,RUFFLES:0,SHELLS:0,ROPE:0,LEAVES:0,WAVE:0,BEADS:0,DROPS:0,SWAG:0}:{}),...config.designPrices,...(config.catalogPricing?{paws:3000,topCream:1000,fullCream:1000,dogTopper:3000}:{}),sideSeasonal:3000,christmasTree:3000,BEADS:1000,SWAG:1000,nameText:0,topCream:decoration.creamType==="PLANTBASEDMILK"?1500:0,fullCream:decoration.creamType==="PLANTBASEDMILK"?3000:1500};
}
export function decorationIsPriced(config:LayeredCakeConfig,decoration:CakeDecoration){
 const keys:DesignKey[]=[...(decoration.christmasTree?["christmasTree" as const]:[]),...(decoration.seasonal&&decoration.seasonal!=="NONE"?["sideSeasonal" as const]:[]),...(decoration.pattern&&decoration.pattern!=="NONE"?[decoration.pattern]:[]),...(decoration.coating==="TOP"?["topCream" as const]:decoration.coating==="FULL"?["fullCream" as const]:[]),...(decoration.paws?["paws" as const]:[]),...(decoration.bones?["bones" as const]:[]),...(decoration.dogPortrait?["dogPortrait" as const]:[]),...(decoration.dogTopper?["dogTopper" as const]:[]),...(decoration.nameText&&!decoration.dogPortrait&&!decoration.dogTopper?["nameText" as const]:[])];
 return keys.every(key=>layeredDesignPrices(config,decoration)[key]!==undefined);
}
export function decorationPrice(config:LayeredCakeConfig,count:number,decoration:CakeDecoration=emptyDecoration()){
  if(decoration.creamColor!==undefined&&!DAIRY_COLORS.some(c=>c.id===decoration.creamColor))throw Error("Ընտրիր կրեմի երանգը։");
  if(decoration.seasonal!==undefined&&!["NONE","SNOWFLAKES","TREES","HEARTS"].includes(decoration.seasonal))throw Error("Ընտրիր ամանորյա նախշը։");
  if(decoration?.pattern!==undefined&&![...CAKE_PATTERNS,"SHELLS","RUFFLES","GARLAND","CONFETTI","ROPE","LEAVES","WAVE","DROPS","SWAG"].includes(decoration.pattern))throw Error("Ընտրիր նախշը։");
  if(decoration?.patternColor!==undefined&&!PATTERN_COLORS.some(color=>color.id===decoration.patternColor))throw Error("Ընտրիր նախշերի գույնը։");
  if(decoration?.size!==undefined&&!["MIDI","STANDARD"].includes(decoration.size))throw Error("Ընտրիր տորթի չափը։");
  if(!decoration||!["NONE","TOP","FULL"].includes(decoration.coating)||typeof decoration.paws!=="boolean"||typeof decoration.dogPortrait!=="boolean"||(decoration.customRequest!==undefined&&(typeof decoration.customRequest!=="string"||decoration.customRequest.length>2000)))throw Error("Ստուգիր դիզայնի ընտրությունը։");
  if(decoration.dogTopper!==undefined&&typeof decoration.dogTopper!=="boolean"||decoration.dogTopper&&decoration.dogPortrait)throw Error("Ընտրիր շան պատկերի մեկ տարբերակ։");
  if (decoration.christmasTree !== undefined && typeof decoration.christmasTree !== "boolean") throw Error("Ստուգիր տոնածառի ընտրությունը։");
  if (decoration.christmasTree && (decoration.nameText || decoration.dogPortrait || decoration.dogTopper)) throw Error("Ընտրիր տորթի վերևի դիզայնի մեկ տարբերակ։");
  if(decoration.bones!==undefined&&typeof decoration.bones!=="boolean")throw Error("Ստուգիր կողային դիզայնը։");
  if(!decorationIsPriced(config,decoration))throw Error("Դիզայնի ընտրված մասերի գները դեռ չեն հրապարակվել։");
  if(decoration.nameText!==undefined&&typeof decoration.nameText!=="boolean"||decoration.petName!==undefined&&(typeof decoration.petName!=="string"||decoration.petName.length>40))throw Error("Ստուգիր կենդանու անունը։");
  const p=layeredDesignPrices(config,decoration);
  return ((decoration.christmasTree?Math.round(p.christmasTree*100):0)+(decoration.seasonal&&decoration.seasonal!=="NONE"?Math.round(p.sideSeasonal*100):0)+(decoration.pattern&&decoration.pattern!=="NONE"?Math.round((p[decoration.pattern]??0)*100):0)+(decoration.coating==="FULL"?Math.round((p.fullCream??0)*100):decoration.coating==="TOP"?Math.round((p.topCream??0)*100):0)+(decoration.paws?Math.round((p.paws??0)*100):0)+(decoration.bones?Math.round((p.bones??0)*100):0)+(decoration.dogPortrait?Math.round((p.dogPortrait??0)*100):0)+(decoration.dogTopper?Math.round((p.dogTopper??0)*100):0)+(decoration.nameText&&!decoration.dogPortrait&&!decoration.dogTopper?Math.round((p.nameText??0)*100):0))/100;
}
const noTopping={id:"",name:"",image:"",price:0};
export function layeredCakePrice(config:LayeredCakeConfig,selections:LayerSelection[],toppingId:string,decoration:CakeDecoration=emptyDecoration()):number {
  selections=commonCreamSelections(selections,decoration);
  if(decoration.nameText&&!decoration.petName?.trim())throw Error("Լրացրու կենդանու անունը։");
  if(selections.length<config.minLayers||(config.maxLayers!==null&&selections.length>config.maxLayers))throw Error("Շերտերի քանակը սխալ է։");
  const topping=toppingId?config.toppings.find(part=>part.id===toppingId):noTopping;if(!topping)throw Error("Ընտրիր վերևի դիզայնը։");
  const total=(Math.round((config.ingredientPrices||config.catalogPricing?0:layerCountPrice(config.pricing,selections.length))*100)+selections.reduce((sum,selection,index)=>sum+Math.round(layerExtras(config,selection,decoration.size,index)*100),0)+Math.round(topping.price*100)+Math.round(decorationPrice(config,selections.length,decoration)*100))/100;
  if(!Number.isFinite(total)||total>9999999999.99)throw Error("Տորթի գումարը չափազանց մեծ է։");
  return total;
}
export function layeredStartingPrice(config:LayeredCakeConfig):number {
  if(config.startingPrice!==undefined)return config.startingPrice;
  if(config.catalogPricing){
    const choices=[...LAYER_FRUIT.map(key=>({...defaultLayerSelection(config.layers[0].id),cakeType:"FRUIT" as const,selectedVegetables:[key],creamType:""})),...LAYER_VEGETABLES.map(key=>({...defaultLayerSelection(config.layers[0].id),cakeType:"VEGETABLES" as const,selectedVegetables:[key],creamType:""})),...LAYER_MEAT.map(key=>({...defaultLayerSelection(config.layers[0].id),selectedAnimal:key,creamType:""}))];
    return ["MIDI","STANDARD"].reduce((min,size)=>Math.min(min,Array.from({length:config.minLayers},(_,index)=>Math.min(...choices.map(recipe=>layerExtras(config,recipe,size as "MIDI"|"STANDARD",index)))).reduce((a,b)=>a+b,0)),Infinity);
  }
  const ingredientMin=Math.min(...[...LAYER_VEGETABLES,...LAYER_FRUIT].map(key=>(config.ingredientPrices??config.ingredientExtras)[key as keyof IngredientPrices]??0));
  return Math.round(((config.ingredientPrices?0:layerCountPrice(config.pricing,config.minLayers))+((config.ingredientPrices?0:Math.min(...config.layers.map(part=>part.price)))+ingredientMin)*config.minLayers+Math.min(...config.toppings.map(part=>part.price)))*100)/100;
}
export function layeredSnapshot(config:LayeredCakeConfig,selections:LayerSelection[],toppingId:string,decoration:CakeDecoration=emptyDecoration()){
  selections=commonCreamSelections(selections,decoration);
  const price=layeredCakePrice(config,selections,toppingId,decoration);
  return {price,options:{productKind:"LAYERED_CAKE",cakeType:"LAYERED_CAKE",cakeSize:decoration.size==="MIDI"?"midi":"standart",layers:selections.map((selection,index)=>({...config.layers.find(part=>part.id===selection.layerId)!,...selection,selectedAnimal:selection.cakeType==="MEAT"?selection.selectedAnimal:"",selectedVegetables:[...selection.selectedVegetables],extras:layerExtras(config,selection,decoration.size,index)})),topping:{...(config.toppings.find(part=>part.id===toppingId)??noTopping)},decoration:{...decoration,...cakeDecorationFeatures(decoration)},decorationPrice:decorationPrice(config,selections.length,decoration),customDesignNeedsQuote:!!decoration.customRequest?.trim(),layerBasePrice:config.ingredientPrices||config.catalogPricing?0:layerCountPrice(config.pricing,selections.length)}};
}
