import {NextRequest} from "next/server";
import {body,clientKey,credentials,db,failure,GiftError,isUuid,response,rpc} from "@/lib/gift-cards/server";
import {priceGiftCart} from "@/lib/gift-cards/price";
export const runtime="nodejs";
export async function POST(request:NextRequest){try{const data=await body(request),secret=credentials(data),ip=clientKey(request);
 if(data.currency&&data.currency!=="AMD")throw new GiftError("CURRENCY_UNSUPPORTED");
 if(!await rpc("gift_rate_limit",{p_key:`checkout:${ip}`}))throw new GiftError("RATE_LIMIT",429);
 if(!Array.isArray(data.items)||!data.items.length||data.items.length>100||data.items.some((item:{id:unknown})=>!isUuid(item.id)))throw new GiftError("CATALOG_CHANGED");
 const ids=[...new Set(data.items.map((item:{id:string})=>item.id))];
 const rows=await db<Record<string,unknown>[]>(`catalog_products?select=*&id=in.(${ids.join(",")})`);
 let priced;try{priced=priceGiftCart(rows,data.items);}catch{throw new GiftError("CATALOG_CHANGED");}
 if(data.expectedTotal!==undefined&&(!Number.isFinite(data.expectedTotal)||Math.floor(data.expectedTotal)!==priced.total))throw new GiftError("CATALOG_CHANGED");
 if(!data.id){const verified=await rpc<Record<string,unknown>>("gift_verify",{p_identifier:secret.identifier,p_pin:secret.pin,p_client:ip});if(verified.error)return response(verified,400);if(verified.status!=="active")throw new GiftError("UNAVAILABLE");return response({giftAmount:Math.min(priced.total,Number(verified.balance)),balance:verified.balance,productTotal:priced.total,card_number:verified.card_number});}
 if(!isUuid(data.id)||typeof data.phone!=="string"||data.phone.trim().length<3||data.phone.length>50||!data.delivery||!["pickup","delivery"].includes(data.delivery.deliveryOption)||!Number.isFinite(data.deliveryFee)||data.deliveryFee<0||data.deliveryFee>100000)throw new GiftError("INVALID_REQUEST");
 const payload={phone:data.phone,delivery:{...data.delivery,currency:"AMD"},deliveryFee:data.deliveryFee,items:priced.items.map(({...item})=>item)};
 const result=await rpc<Record<string,unknown>>("gift_submit_order",{p_id:data.id,p_payload:payload,p_identifier:secret.identifier,p_pin:secret.pin,p_client:ip,p_eligible:priced.total});return response(result,result.error?400:200);
 }catch(e){return failure(e);}}
