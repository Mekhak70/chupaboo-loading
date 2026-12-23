import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { admin,body,db,failure,GiftError,isUuid,publicFields,response,rpc,secrets } from "@/lib/gift-cards/server";
export const runtime="nodejs";
export const maxDuration=300;
export async function GET(request:NextRequest){try{await admin(request);const q=request.nextUrl.searchParams;
 if(q.has("id")){const id=q.get("id");if(!isUuid(id))throw new GiftError("INVALID_REQUEST");const readAll=async(table:string)=>{const all:unknown[]=[];for(let offset=0;;offset+=1000){const rows=await db<unknown[]>(`${table}?gift_card_id=eq.${id}&select=*&order=created_at.desc,id&limit=1000&offset=${offset}`);all.push(...rows);if(rows.length<1000)return all;}};const [transactions,audit]=await Promise.all([readAll('gift_card_transactions'),readAll('gift_card_audit')]);return response({transactions,audit});}
 const search=q.get("search")||"",status=q.get("status")||"",page=Math.max(0,Number(q.get("page"))||0);if(search&&!/^CH-[0-9]{0,12}$/i.test(search))throw new GiftError("INVALID_REQUEST");
 const params=new URLSearchParams({select:publicFields,order:"created_at.desc,card_number.desc",limit:"500",offset:String(page*500)});if(search)params.set("card_number",`ilike.${search}*`);if(status){if(!["inactive","active","depleted","blocked","expired"].includes(status))throw new GiftError("INVALID_REQUEST");if(status==="expired")params.set("or",`(status.eq.expired,expires_at.lte.${new Date().toISOString()})`);else params.set("status",`eq.${status}`);}
 const [cards,stats]=await Promise.all([db(`gift_cards?${params}`),rpc("gift_stats",{})]);return response({cards,stats});
 }catch(e){return failure(e);}}
export async function POST(request:NextRequest){try{const actor=await admin(request),data=await body(request);if(!isUuid(data.key))throw new GiftError("INVALID_REQUEST");
 if(data.action==="create"){if(!Number.isInteger(data.count)||data.count<1||data.count>500)throw new GiftError("INVALID_REQUEST");const cards:unknown[]=[];
 // Keep each bcrypt batch below the database statement timeout. Already created
 // PINs are always returned if a later chunk fails; they cannot be fetched again.
 for(let offset=0;offset<data.count;offset+=20){
  const hex=createHash('sha256').update(`${data.key}:${offset}`).digest('hex');const key=`${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-8${hex.slice(17,20)}-${hex.slice(20,32)}`;
  try{cards.push(...await rpc<unknown[]>("gift_create_batch",{p_cards:secrets(Math.min(20,data.count-offset)),p_actor:actor,p_key:key}));}
  catch(e){if(!cards.length)throw e;return response({cards,partial:true,requested:data.count});}
 }
 return response({cards,partial:false,requested:data.count});}
 if(!isUuid(data.id)||!["activation","top_up","block","unblock","expiry"].includes(data.action))throw new GiftError("INVALID_REQUEST");
 if(["activation","top_up"].includes(data.action)&&(!Number.isSafeInteger(data.amount)||data.amount<1||data.amount>10000000))throw new GiftError("INVALID_AMOUNT");
 if(data.expiresAt&&(!Number.isFinite(Date.parse(data.expiresAt))||Date.parse(data.expiresAt)<=Date.now()))throw new GiftError("INVALID_EXPIRY");
 return response(await rpc("gift_admin_update",{p_id:data.id,p_action:data.action,p_amount:data.amount||null,p_expires:data.expiresAt||null,p_key:data.key,p_actor:actor,p_description:typeof data.description==="string"?data.description.slice(0,500):""}));
 }catch(e){return failure(e);}}
