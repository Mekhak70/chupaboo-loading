import {NextRequest} from 'next/server';
import {admin,body,db,failure,GiftError,isUuid,response} from '@/lib/gift-cards/server';
export const runtime='nodejs';
export async function GET(request:NextRequest){try{await admin(request);return response(await db('promo_codes?select=id,code,percent,scope,active,created_at,used_at,order_id&order=created_at.desc&limit=1000'));}catch(e){return failure(e);}}
export async function POST(request:NextRequest){try{
 const actor=await admin(request),data=await body(request);
 if(data.action==='toggle'){
  if(!isUuid(data.id)||typeof data.active!=='boolean')throw new GiftError('INVALID_REQUEST');
  await db(`promo_codes?id=eq.${data.id}&used_at=is.null`,{method:'PATCH',body:JSON.stringify({active:data.active})});return response({ok:true});
 }
 const code=typeof data.code==='string'?data.code.trim().toUpperCase():'';
 if(!/^[A-Z0-9_-]{3,40}$/.test(code)||!Number.isInteger(data.percent)||data.percent<1||data.percent>100||!['all','party'].includes(data.scope))throw new GiftError('INVALID_REQUEST');
 const existing=await db<unknown[]>(`promo_codes?select=id&code=eq.${code}`);if(existing.length)throw new GiftError('PROMO_EXISTS');
 await db('promo_codes',{method:'POST',body:JSON.stringify({code,percent:data.percent,scope:data.scope,created_by:actor})});return response({ok:true});
}catch(e){return failure(e);}}
