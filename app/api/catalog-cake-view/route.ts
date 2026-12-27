import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

const recent = new Map<string, number>();
export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin && !(process.env.NODE_ENV === "development" && origin === process.env.CHECKOUT_DEV_ORIGIN)) return new NextResponse(null,{status:403});
  const token=process.env.TELEGRAM_BOT_TOKEN,chat=process.env.TELEGRAM_CHAT_ID;
  if(!token||!chat)return NextResponse.json({error:"Notifications not configured"},{status:503});
  let pendingKey: string | undefined;
  try {
    const body=await request.text();if(body.length>300)return new NextResponse(null,{status:413});
    const {productId}=JSON.parse(body);
    if(typeof productId!=="string"||!/^[\da-f-]{36}$/i.test(productId))return new NextResponse(null,{status:400});
    const key=`${request.headers.get("x-forwarded-for")?.split(",")[0]||"local"}:${productId}`;
    const now=Date.now();for(const [key,time] of recent)if(now-time>60000)recent.delete(key);
    if(recent.has(key))return NextResponse.json({ok:true});
    recent.set(key,now);
    pendingKey=key;
    const {data,error}=await supabase.from("catalog_products").select("name,section").eq("id",productId).eq("is_active",true).maybeSingle();
    if(error||!data){recent.delete(key);return new NextResponse(null,{status:404});}
    const url=data.section==="party"?`https://chupaboo.com/hy/partyshop?product=${productId}`:data.section==="available"?`https://chupaboo.com/hy/product/available/${productId}`:`https://chupaboo.com/hy/product/${productId}`;
    const response=await fetch(`https://api.telegram.org/bot${token}/sendMessage`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({chat_id:chat,text:`👀 Ապրանքի դիտում\n${data.name}\n${url}`}),signal:AbortSignal.timeout(8000)});
    if(!response.ok){recent.delete(key);return new NextResponse(null,{status:502});}
    return NextResponse.json({ok:true});
  } catch {if(pendingKey)recent.delete(pendingKey);return new NextResponse(null,{status:502});}
}
