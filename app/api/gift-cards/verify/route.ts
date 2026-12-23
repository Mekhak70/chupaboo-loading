import { NextRequest } from "next/server";
import {body,clientKey,credentials,failure,response,rpc} from "@/lib/gift-cards/server";
export const runtime="nodejs";
export async function POST(request:NextRequest){try{const data=credentials(await body(request));const result=await rpc<Record<string,unknown>>("gift_verify",{p_identifier:data.identifier,p_pin:data.pin,p_client:clientKey(request)});return response(result,result.error?(result.error==="RATE_LIMIT"?429:400):200);}catch(e){return failure(e);}}
