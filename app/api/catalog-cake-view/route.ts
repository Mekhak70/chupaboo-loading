import { NextRequest, NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { supabase } from "@/lib/supabase";

const recent = new Map<string, number>();
const holiday = new Map([
  ["classic", ["Փոքր՝ դասական", "holiday-box.png"]],
  ["cookies", ["Փոքր՝ մինի տոնական տորթերով", "holiday-box-cookies.jpg"]],
  ["large", ["Մեծ", "holiday-box-large.jpg"]],
]);
const meats = new Map([["CHICKEN","Հավ"],["BEEF","Տավար"],["LAMB","Գառ"],["TURKEY","Հնդկահավ"],["SALMON","Սաղմոն"]]);
const designs = new Map([["STANDARD","Ստանդարտ"],["CUSTOM_PHOTO","Անհատական նկար"],["CUSTOM_TEXT","Անհատական գրություն"],["NAME_TEXT","Անուն"]]);
type View = { name:string; path:string; photo?:string; file?:string; option?:string };

async function resolveView(id:string, option:string): Promise<View | null> {
  if (id === "holiday-box") {
    const [key, meat, ...rest] = (option || "classic").split(":");
    const box = holiday.get(key);
    if (!box || rest.length || (meat !== undefined && !meats.has(meat))) return null;
    return {name:"Ամանորյա սեթ", path:"holiday-box", file:box[1],
      option:option ? box[0] + (meat ? " · " + meats.get(meat) : "") : undefined};
  }
  if (id === "gift-card") {
    if (option && !["DIGITAL","PHYSICAL"].includes(option)) return null;
    return {name:"Նվեր քարտ", path:"gift-cards", file:"gift-cards/purple-puppy-print.png",
      option:option ? (option==="DIGITAL" ? "Թվային" : "Ֆիզիկական") : undefined};
  }
  const {data,error} = await supabase.from("catalog_products")
    .select("name,section,product_kind,image_path,additional_image_paths,donut_variants,design_types")
    .eq("id",id).eq("is_active",true).maybeSingle();
  if (error || !data) return null;
  const party = data.section === "party", available = data.section === "available";
  const donut = data.product_kind === "DONUT_BOX", layered = data.product_kind === "LAYERED_CAKE";
  const category = party ? "Party Shop" : available ? "Առկա" : donut ? "Դոնաթներ" : layered ? "Շերտավոր տորթ" : "Տորթ";
  let image = data.image_path || data.additional_image_paths?.[0];
  let label: string | undefined;
  if (option) {
    if (donut && option.startsWith("donut:") && Array.isArray(data.donut_variants)) {
      const variant = data.donut_variants.find((v:{id:string})=>v?.id === option.slice(6));
      if (!variant?.name) return null;
      label = variant.name;
      image = variant.image_path || image;
    } else if (donut && /^(2|4|6|8|10|12)$/.test(option)) label = option + " հատ";
    else if (layered && ["MIDI","STANDARD"].includes(option)) label = option === "MIDI" ? "Միդի" : "Ստանդարտ";
    else if (data.section==="cake" && !donut && designs.has(option) && (data.design_types?.includes(option) || (option==="CUSTOM_TEXT" && data.design_types?.includes("CUSTOM_DESIGN")))) label = designs.get(option);
    else return null;
  }
  const path = party ? "partyshop?product="+id : available ? "product/available/"+id : "product/"+id;
  let photo: string | undefined;
  if (typeof image === "string" && image) {
    photo = /^https?:\/\//i.test(image) ? image : supabase.storage.from("catalog-images").getPublicUrl(image).data.publicUrl;
    const drive = photo?.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|[^#]*[?&]id=)([\w-]+)/);
    if (drive) photo = "https://drive.google.com/thumbnail?sz=w1200&id="+drive[1];
  }
  return {name:category+" · "+data.name, path, photo, option:label};
}

async function notify(view:View, token:string, chat:string) {
  const base = "https://api.telegram.org/bot"+token+"/";
  const caption = [view.option ? "🔎 Տարբերակի ընտրություն" : "👀 Ապրանքի դիտում",
    view.name.slice(0,350),view.option?.slice(0,300),"https://chupaboo.com/hy/"+view.path].filter(Boolean).join("\n");
  const json = (method:string, fields:Record<string,string>) => fetch(base+method,{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({chat_id:chat,...fields}),signal:AbortSignal.timeout(8000),
  });
  let result:Response | undefined;
  if (view.file) {
    const bytes = await readFile(join(process.cwd(),"public",view.file)).catch(()=>null);
    if (bytes) {
      const form = new FormData();
      form.set("chat_id",chat);
      form.set("caption",caption);
      form.set("photo",new Blob([new Uint8Array(bytes)],{type:view.file.endsWith(".png")?"image/png":"image/jpeg"}),view.file.split("/").pop());
      result = await fetch(base+"sendPhoto",{method:"POST",body:form,signal:AbortSignal.timeout(12000)});
    }
  } else if (view.photo) result = await json("sendPhoto",{photo:view.photo,caption});
  async function accepted(response: Response) {
    if (response.ok) return true;
    const error = await response.json().catch(() => null);
    // Never log the Telegram URL, token, chat identifier or request body.
    const reason = error?.description === "Bad Request: chat not found" ? "chat not found — check TELEGRAM_CHAT_ID and /start"
      : response.status === 403 ? "bot blocked or missing permissions"
      : response.status === 401 ? "invalid bot token"
      : response.status === 429 ? "rate limited" : "Telegram rejected notification";
    console.error("[product-view]", response.status, reason);
    return false;
  }
  if (result && result.status !== 400) return accepted(result);
  // Telegram can reject a remote image. Keep the view and a link to the photo.
  return accepted(await json("sendMessage",{text:[caption,view.photo].filter(Boolean).join("\n")}));
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin && !(process.env.NODE_ENV === "development" && origin === process.env.CHECKOUT_DEV_ORIGIN)) return new NextResponse(null,{status:403});
  const token=process.env.TELEGRAM_VIEW_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN,chat=process.env.TELEGRAM_VIEW_CHAT_ID || process.env.TELEGRAM_CHAT_ID;
  if(!token||!chat)return NextResponse.json({error:"Notifications not configured"},{status:503});
  let pendingKey: string | undefined;
  try {
    const body=await request.text();if(body.length>300)return new NextResponse(null,{status:413});
    const {productId,option=""}=JSON.parse(body);
    if(typeof productId!=="string"||(!["holiday-box","gift-card"].includes(productId)&&!/^[\da-f-]{36}$/i.test(productId))||typeof option!=="string")return new NextResponse(null,{status:400});
    const key=JSON.stringify([request.headers.get("x-forwarded-for")?.split(",")[0]||"local",productId,option]);
    const now=Date.now();for(const [key,time] of recent)if(now-time>60000)recent.delete(key);
    if(recent.has(key))return NextResponse.json({ok:true});
    recent.set(key,now);
    pendingKey=key;
    const view=await resolveView(productId,option);
    if(!view){recent.delete(key);return new NextResponse(null,{status:404});}
    if(!await notify(view,token,chat)){recent.delete(key);return new NextResponse(null,{status:502});}
    return NextResponse.json({ok:true});
  } catch {if(pendingKey)recent.delete(pendingKey);return new NextResponse(null,{status:502});}
}
