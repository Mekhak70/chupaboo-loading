import { NextRequest } from "next/server";
import { clientKey,db,failure,GiftError,response,rpc } from "@/lib/gift-cards/server";
export const runtime="nodejs";
export async function GET(request:NextRequest){try{const token=request.nextUrl.searchParams.get("token");if(!token||!/^[0-9a-f]{64}$/.test(token))throw new GiftError("NOT_FOUND",404);
 if(!await rpc("gift_rate_limit",{p_key:`metadata:${clientKey(request)}`}))throw new GiftError("RATE_LIMIT",429);
 const cards=await db<{card_number:string;status:string;expires_at:string|null}[]>(`gift_cards?public_token=eq.${token}&select=card_number,status,expires_at&limit=1`);if(!cards.length)throw new GiftError("NOT_FOUND",404);
 const card=cards[0];if(card.expires_at&&Date.parse(card.expires_at)<=Date.now())card.status="expired";return response(card);
 }catch(e){return failure(e);}}
