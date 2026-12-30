import {holidayBoxId} from "@/lib/holiday-box";
import {giftCardPurchasePrice} from "@/lib/gift-card-purchase";
import {NextRequest} from 'next/server';
import {body,clientKey,credentials,db,failure,GiftError,isUuid,response,rpc} from '@/lib/gift-cards/server';
import {priceGiftCart} from '@/lib/gift-cards/price';
import {applyPromo,type Promo} from '@/lib/promo-codes/price';
export const runtime='nodejs';
export async function POST(request:NextRequest){try{
 const data=await body(request),code=typeof data.code==='string'?data.code.trim().toUpperCase():'';
 if(!/^[A-ZԱ-Ֆ0-9_-]{3,40}$/.test(code)||!Array.isArray(data.items)||data.items.length<1||data.items.length>100)throw new GiftError('INVALID_REQUEST');
 if(data.id!==undefined&&!isUuid(data.id))throw new GiftError('INVALID_REQUEST');
 const [promo]=await db<(Promo&{active:boolean;used_at:string|null;order_id:string|null;reusable:boolean;expires_at:string|null})[]>(`promo_codes?select=code,percent,scope,active,used_at,order_id,reusable,expires_at&code=eq.${encodeURIComponent(code)}`);
 if(!promo||((!promo.active||(!promo.reusable&&promo.used_at)||(promo.expires_at&&new Date(promo.expires_at).getTime()<=Date.now()))&&(!data.id||promo.order_id!==data.id)))throw new GiftError('PROMO_UNAVAILABLE');
 const catalogItems:Record<string,unknown>[]=[],virtualItems:Record<string,unknown>[]=[];
 for(const item of data.items){
  if(!item||typeof item!=='object')throw new GiftError('INVALID_REQUEST');
  if(isUuid(item.id)){catalogItems.push(item);continue;}
  if(item.options?.holidayBox===true){
   const meat=item.options.selectedAnimal;
   const size=item.options.holidaySize ?? 'small';
   const cookies=item.options.holidayVariant==='cookies';
   if(item.options.holidayVariant!==undefined&&(!cookies||size!=='small'))throw new GiftError('CATALOG_CHANGED');
   if((size!=='small'&&size!=='large')||typeof meat!=='string'||item.id!==holidayBoxId(meat,size,cookies))throw new GiftError('CATALOG_CHANGED');
   catalogItems.push({id:item.id,quantity:item.quantity,ingredient:meat,options:{holidayBox:true,holidaySize:size,...(cookies?{holidayVariant:"cookies"}:{}),selectedAnimal:meat}});
   continue;
  }
  const amount=item.options?.amount;
  if(item.options?.productKind!=='GIFT_CARD'||!Number.isSafeInteger(amount)||amount<5000||amount>50000||item.id!==`gift-card-${amount}${item.options.format?"-"+String(item.options.format).toLowerCase():""}`||!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>10000)throw new GiftError('CATALOG_CHANGED');
  if(typeof item.options.recipient!=='string'||item.options.recipient.length>80||typeof item.options.giftMessage!=='string'||item.options.giftMessage.length>500)throw new GiftError('INVALID_REQUEST');
  virtualItems.push({...item,name:'CHUPABOO Gift Card',price:giftCardPurchasePrice(amount,item.options.format)});
 }
 const ids=[...new Set(catalogItems.map(item=>item.id).filter(isUuid))];
 const rows=ids.length?await db<Record<string,unknown>[]>(`catalog_products?select=*&id=in.(${ids.join(',')})`):[];
 // Whole boxes have a fixed recipe price and no catalog UUID.
 for(const item of catalogItems){
  if(!isUuid(item.id))rows.push({id:item.id,section:'holiday-box',is_active:true,name:`Ամանորյա սեթ — ${String(item.id).startsWith('holiday-box-large-')?'Մեծ':String(item.id).startsWith('holiday-box-cookies-')?'Փոքր՝ մինի տոնական տորթերով':'Փոքր՝ դասական'} · ${item.ingredient}`,price:0});
 }
 let priced;try{priced=priceGiftCart(rows,catalogItems);}catch{throw new GiftError('CATALOG_CHANGED');}
 let ci=0,vi=0;
 const repricedItems=data.items.map((item:Record<string,unknown>)=>(isUuid(item.id)||String(item.id).startsWith("holiday-box-"))?priced.items[ci++]:virtualItems[vi++]) as {id:unknown;price:number;quantity:number;[key:string]:unknown}[];
 const quote=applyPromo(repricedItems,rows,promo);if(quote.discount<=0)throw new GiftError('PROMO_NOT_APPLICABLE');
 if(!data.id)return response({...quote,code,percent:promo.percent,scope:promo.scope});
 if(typeof data.expectedTotal!=='number'||data.expectedTotal!==quote.total)throw new GiftError('PROMO_CHANGED');
 if(typeof data.phone!=='string'||data.phone.trim().length<3||data.phone.length>50||!data.delivery||!['pickup','delivery'].includes(data.delivery.deliveryOption)||typeof data.deliveryFee!=='number'||!Number.isFinite(data.deliveryFee)||data.deliveryFee<0||data.deliveryFee>100000)throw new GiftError('INVALID_REQUEST');
 const payload={phone:data.phone.trim(),deliveryFee:data.delivery.deliveryOption==='delivery'?data.deliveryFee:0,delivery:{...data.delivery,promo_code:{code,percent:promo.percent,scope:promo.scope,discount:quote.discount}},items:quote.items};
 let gift=null;if(data.identifier!==undefined){const secret=credentials(data);gift={...secret,client:clientKey(request),eligible:Math.floor(quote.total)};}
 const result=await rpc<{id?:string;error?:string}>('promo_submit_order',{p_code:code,p_percent:promo.percent,p_scope:promo.scope,p_id:data.id,p_payload:payload,p_gift:gift});
 return response(result,result.error?400:200);
}catch(e){return failure(e);}}
