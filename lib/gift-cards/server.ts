import "server-only";
import { createHmac, randomBytes, randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { FINANCE_ADMIN_UID } from "@/lib/finance";

export class GiftError extends Error {constructor(public code:string,public status=400){super(code);}}
function settings(){const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!url||!key)throw new GiftError("NOT_CONFIGURED",503);return {url,key};}
export async function db<T>(path:string,init:RequestInit={}):Promise<T>{
 const {url,key}=settings();const res=await fetch(`${url}/rest/v1/${path}`,{...init,cache:"no-store",headers:{apikey:key,Authorization:`Bearer ${key}`,"Content-Type":"application/json",...init.headers},signal:AbortSignal.timeout(300000)});
 const data=await res.json().catch(()=>null);if(!res.ok){console.error("Gift card database:",data?.code);throw new GiftError("DATABASE_ERROR",503);}return data as T;
}
export const rpc=<T>(name:string,args:Record<string,unknown>)=>db<T>(`rpc/${name}`,{method:"POST",body:JSON.stringify(args)});
export const response=(data:unknown,status=200)=>NextResponse.json(data,{status,headers:{"Cache-Control":"no-store, private","Referrer-Policy":"no-referrer"}});
export function failure(error:unknown){return response({error:error instanceof GiftError?error.code:"REQUEST_FAILED"},error instanceof GiftError?error.status:500);}
export function sameOrigin(request:NextRequest){const origin=request.headers.get("origin");if(origin&&origin!==request.nextUrl.origin&&!(process.env.NODE_ENV==="development"&&origin===process.env.CHECKOUT_DEV_ORIGIN))throw new GiftError("INVALID_ORIGIN",403);}
export async function body(request:NextRequest){sameOrigin(request);const reader=request.body?.getReader();if(!reader)throw new GiftError("INVALID_REQUEST");const parts:Uint8Array[]=[];let size=0;while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>250000){await reader.cancel();throw new GiftError("TOO_LARGE",413);}parts.push(chunk.value);}try{const parsed=JSON.parse(Buffer.concat(parts).toString("utf8"));if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error();return parsed;}catch{throw new GiftError("INVALID_REQUEST");}}
export function clientKey(request:NextRequest){const secret=process.env.GIFT_CARD_RATE_LIMIT_SECRET;if(!secret||secret.length<32)throw new GiftError("NOT_CONFIGURED",503);
 // Trust proxy headers only on the deployment platform; self-hosted instances must set a trusted proxy.
 const ip=process.env.VERCEL?(request.headers.get("x-vercel-forwarded-for")||request.headers.get("x-forwarded-for"))?.split(",")[0]?.trim():process.env.GIFT_CARD_TRUST_PROXY==="true"?request.headers.get("x-forwarded-for")?.split(",")[0]?.trim():"shared-local";
 return createHmac("sha256",secret).update(ip||"unknown").digest("hex");}
export async function admin(request:NextRequest){sameOrigin(request);const token=request.headers.get("authorization");if(!token?.startsWith("Bearer "))throw new GiftError("ADMIN_REQUIRED",401);const {url,key}=settings();const res=await fetch(`${url}/auth/v1/user`,{headers:{apikey:key,Authorization:token},cache:"no-store"});const user=await res.json();if(!res.ok||user.id!==FINANCE_ADMIN_UID)throw new GiftError("ADMIN_REQUIRED",403);return user.id as string;}
export const isUuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
export function credentials(data:Record<string,unknown>){if(typeof data.identifier!=="string"||data.identifier.length>100||typeof data.pin!=="string"||!/^\d{8}$/.test(data.pin))throw new GiftError("INVALID_PIN");const identifier=data.identifier.trim();return {identifier:/^CH-/i.test(identifier)?identifier.toUpperCase():identifier,pin:data.pin};}
export function secrets(count:number){return Array.from({length:count},()=>({token:randomBytes(32).toString("hex"),pin:String(randomInt(10000000,100000000))}));}
export const publicFields="id,card_number,public_token,initial_amount,balance,currency,status,created_at,updated_at,activated_at,expires_at";
