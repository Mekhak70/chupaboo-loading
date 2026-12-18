import { supabase } from "@/lib/supabase";
import { randomId } from "@/lib/random-id";
import { donutImageExtensions } from "@/lib/donut-variant-admin";
import { emptyLayeredCake,validateLayeredRecords,type LayeredCakeRecords,type CakeLayerRecord } from "@/lib/layered-cake";
export interface CakeLayerDraft extends Omit<CakeLayerRecord,"price"> {price:number|null;file?:File}
export interface LayeredCakeDraft {startingPrice?:number;minLayers:number;maxLayers:number|null;pricing:LayeredCakeRecords["pricing"];ingredientExtras:Record<string,number>;designPrices?:LayeredCakeRecords["designPrices"];layers:CakeLayerDraft[];toppings:CakeLayerDraft[];examples?:CakeLayerDraft[]}
export const emptyLayeredDraft=():LayeredCakeDraft=>emptyLayeredCake();
export async function uploadLayeredCake(config:LayeredCakeDraft,uploadedPaths:string[]):Promise<LayeredCakeRecords>{
  const validation={...config,examples:(config.examples??[]).map(part=>({...part,image_path:part.file?"catalog/pending":part.image_path})),layers:config.layers.map(part=>({...part,image_path:part.file?"catalog/pending":part.image_path})),toppings:config.toppings.map(part=>({...part,image_path:part.file?"catalog/pending":part.image_path}))};
  validateLayeredRecords(validation);
  const upload=async(parts:CakeLayerDraft[])=>{
    const result:CakeLayerRecord[]=[];
    for(const part of parts){
      let path=part.image_path;
      if(part.file){
        const extension=donutImageExtensions[part.file.type];
        if(!extension||!part.file.size||part.file.size>5*1024*1024)throw Error("Նկարները պետք է լինեն JPG/PNG/WebP և մինչև 5 MB։");
        path=`catalog/${randomId()}.${extension}`;
        const {error}=await supabase.storage.from("catalog-images").upload(path,part.file,{contentType:part.file.type,upsert:false});
        if(error)throw error;uploadedPaths.push(path);
      }
      result.push({id:part.id,name:part.name.trim(),image_path:path,price:Math.round(part.price!*100)/100});
    }
    return result;
  };
  return {...(config.startingPrice!==undefined?{startingPrice:config.startingPrice}:{}),minLayers:config.minLayers,maxLayers:config.maxLayers,pricing:config.pricing,ingredientExtras:config.ingredientExtras,designPrices:{BEADS:config.designPrices?.BEADS??0,DROPS:config.designPrices?.DROPS??0,SWAG:config.designPrices?.SWAG??0,ROPE:config.designPrices?.ROPE??0,LEAVES:config.designPrices?.LEAVES??0,WAVE:config.designPrices?.WAVE??0,RUFFLES:config.designPrices?.RUFFLES??0,SHELLS:config.designPrices?.SHELLS??0,GARLAND:config.designPrices?.GARLAND??0,CONFETTI:config.designPrices?.CONFETTI??0,topCream:config.designPrices?.topCream??1000,fullCream:config.designPrices?.fullCream??1000,paws:config.designPrices?.paws??0,dogPortrait:config.designPrices?.dogPortrait??0,dogTopper:config.designPrices?.dogTopper??3000,nameText:config.designPrices?.nameText??500,bones:config.designPrices?.bones??0},examples:await upload(config.examples??[]),layers:await upload(config.layers),toppings:await upload(config.toppings)};
}
