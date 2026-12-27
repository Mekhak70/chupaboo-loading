"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "@/components/language-provider";
import {useCart} from "@/components/cart-context";
import {CartDrawer} from "@/components/CartDrawer";
import {supabase} from "@/lib/supabase";
import {holidayBoxPrice,HOLIDAY_MEATS} from "@/lib/holiday-box";
import {Gift,Plus,Check,X,ShoppingBag} from "lucide-react";

type Kind="tree"|"blinchiks"|"dolma"|"ham"|"skewer";
type Product={id:string;name:string;price:number;image:string;stock:number;kind:Kind};
const copy={
 hy:{title:"Հավաքիր ամանորյա բոքսը",intro:"Տոնական համեր՝ քո շան համար։ Ընտրիր տեսակներն ու քանակը։",all:"Բոլորը",tree:"Տոնածառ",blinchiks:"3 հատ բլինչիկ",skewer:"Շամփուրիկ",dolma:"3 հատ տոլմա",ham:"Փոքր խոզի բուդ",box:"Քո բոքսը",empty:"Ընտրիր բոքսի առաջին համը",none:"Այս տեսակի ապրանքներ դեռ չկան։",loading:"Բեռնվում է…",error:"Չհաջողվեց բեռնել ապրանքները։",retry:"Կրկին փորձել",add:"Ավելացնել զամբյուղ",total:"Ընդհանուր",currency:"֏",remove:"Հանել",addOne:"Ավելացնել"},
 en:{title:"Build your holiday box",intro:"Festive treats for your dog. Choose the treats and quantities.",all:"All",tree:"Christmas tree",blinchiks:"3 crepes",skewer:"Skewers",dolma:"3 dog dolmas",ham:"Mini pork ham",box:"Your box",empty:"Choose your first treat",none:"No treats in this category yet.",loading:"Loading…",error:"Unable to load treats.",retry:"Try again",add:"Add to cart",total:"Total",currency:"AMD",remove:"Remove",addOne:"Add"},
 ru:{title:"Собери новогодний бокс",intro:"Праздничные угощения для твоей собаки. Выбери виды и количество.",all:"Все",tree:"Ёлочка",blinchiks:"3 блинчика",skewer:"Шашлычки",dolma:"3 долмы для собак",ham:"Мини свиной окорок",box:"Твой бокс",empty:"Выбери первое угощение",none:"В этой категории пока нет товаров.",loading:"Загрузка…",error:"Не удалось загрузить товары.",retry:"Повторить",add:"В корзину",total:"Итого",currency:"AMD",remove:"Убрать",addOne:"Добавить"},
 pl:{title:"Stwórz świąteczny box",intro:"Świąteczne przysmaki dla psa. Wybierz rodzaje i ilość.",all:"Wszystkie",tree:"Choinka",blinchiks:"3 naleśniki",skewer:"Szaszłyki",dolma:"3 dolmy dla psów",ham:"Mini szynka wieprzowa",box:"Twój box",empty:"Wybierz pierwszy przysmak",none:"Brak przysmaków w tej kategorii.",loading:"Ładowanie…",error:"Nie udało się załadować produktów.",retry:"Spróbuj ponownie",add:"Dodaj do koszyka",total:"Razem",currency:"AMD",remove:"Usuń",addOne:"Dodaj"}
};
function classifyKind(ingredients:string|null,name:string):Kind|null{
 const kind=ingredients?.startsWith("holiday-box:")?ingredients.slice(12):null;
 if(kind==="tree"||kind==="blinchiks"||kind==="skewer"||kind==="dolma"||kind==="ham")return kind;
 if(/տոնածառ|christmas tree|ёлоч|choinka/i.test(name))return "tree";
 if(/բլինչ|crepe|blinch|блин|naleś/i.test(name))return "blinchiks";
 if(/տոլմ|dolma|tolma|долм/i.test(name))return "dolma";
 if(/շամփ|շամպ|skewer|shamp|шашл|szasz/i.test(name))return "skewer";
 if(/խոզ|բուդ|բութ|pork|ham\b|окорок|свин|szynk/i.test(name))return "ham";
 return null;
}
const icons={tree:"🎄",blinchiks:"🥞",skewer:"🍢",dolma:"🥬",ham:"🍖"};
export default function HolidayBox(){
 const {language}=useLanguage(),t=copy[language];const {addToCart,orderInfo}=useCart();
 const [meat,setMeat]=useState("CHICKEN");
 const [products,setProducts]=useState<Product[]>([]),[selected,setSelected]=useState<Record<string,number>>({}),[loading,setLoading]=useState(true),[error,setError]=useState(false),[retry,setRetry]=useState(0),[open,setOpen]=useState(false);
 useEffect(()=>{const controller=new AbortController();async function load(){setLoading(true);setError(false);try{
  const list:Product[]=[];
  for(let offset=0;;offset+=500){const {data,error}=await supabase.from("catalog_products").select("id,name,price,image_path,stock_quantity,ingredients").eq("section","available").eq("is_active",true).order("sort_order").order("id").range(offset,offset+499).abortSignal(controller.signal);if(error)throw error;
   for(const row of data??[]){const kind=classifyKind(row.ingredients, row.name);if(!kind)continue;const price=Number(row.price),stock=Number(row.stock_quantity);if(!Number.isFinite(price)||price<0||!Number.isFinite(stock)||stock<1)continue;const path=String(row.image_path||"");list.push({id:row.id,name:row.name,price,stock,kind,image:path?/^https?:\/\//.test(path)?path:supabase.storage.from("catalog-images").getPublicUrl(path).data.publicUrl:""});}
   if(!data||data.length<500)break;
  }if(!controller.signal.aborted)setProducts(list);
 }catch{if(!controller.signal.aborted)setError(true);}finally{if(!controller.signal.aborted)setLoading(false);}}
 void load();return()=>controller.abort();},[retry]);
 const chosen=products.flatMap(p=>Array.from({length:selected[p.id]||0},()=>p)),count=chosen.length,total=holidayBoxPrice(meat);
 const labels={hy:{intro:"Ընտրիր 4 հյուրասիրություն",auto:"Լրացնել իմ փոխարեն",meat:"Մսի տեսակը",ready:"Բոքսը պատրաստ է 🎁",more:"Ընտրիր ևս",unit:"հյուրասիրություն"},en:{intro:"Choose 4 treats",auto:"Fill my box",meat:"Choose the meat",ready:"Your box is ready 🎁",more:"Choose",unit:"more treats"},ru:{intro:"Выбери 4 угощения",auto:"Заполнить за меня",meat:"Выбери мясо",ready:"Бокс готов 🎁",more:"Выбери ещё",unit:"угощения"},pl:{intro:"Wybierz 4 przysmaki",auto:"Uzupełnij za mnie",meat:"Wybierz mięso",ready:"Box gotowy 🎁",more:"Wybierz jeszcze",unit:"przysmaki"}}[language];
 const meatLabels={hy:["Հավ","Տավար","Գառ","Հնդկահավ","Սաղմոն"],en:["Chicken","Beef","Lamb","Turkey","Salmon"],ru:["Курица","Говядина","Баранина","Индейка","Лосось"],pl:["Kurczak","Wołowina","Jagnięcina","Indyk","Łosoś"]}[language];
 function change(p:Product,delta:number){setSelected(old=>{const used=Object.values(old).reduce((a,b)=>a+b,0);return {...old,[p.id]:Math.max(0,Math.min(p.stock,(old[p.id]||0)+(delta>0&&used>=4?0:delta)))};});}
 function fill(){setSelected(old=>{const next={...old};let n=Object.values(next).reduce((a,b)=>a+b,0);while(n<4){let added=false;for(const p of products){if(n>=4)break;if((next[p.id]||0)<p.stock){next[p.id]=(next[p.id]||0)+1;n++;added=true;}}if(!added)break;}return next;});}
 const money=(n:number)=>`${new Intl.NumberFormat(language).format(n)} ${t.currency}`;
 function add(){if(count!==4)return;for(const p of products.filter(p=>selected[p.id]))addToCart({id:p.id,name:p.name,image:p.image,price:total/4,quantity:selected[p.id],ingredient:meat,options:{holidayBox:true,selectedAnimal:meat}});setSelected({});setOpen(true);}
 return <main className="min-h-[70vh] bg-[#faf8f5] px-4 py-6 pb-80 text-[#69429a] sm:pb-16"><div className="mx-auto max-w-6xl"><header className="mb-6"><Gift className="mb-3" size={28}/><h1 className="text-2xl font-extrabold md:text-4xl">{labels.intro}</h1><p className="mt-2 text-sm text-[#867395]">{t.title}</p></header><div className="grid items-start gap-6 xl:grid-cols-[1fr_320px]"><section>
 <div className="mb-5 rounded-3xl bg-white p-4"><h2 className="mb-3 font-bold">{labels.meat}</h2><div className="flex flex-wrap gap-2">{HOLIDAY_MEATS.map((key,i)=><button key={key} aria-pressed={meat===key} onClick={()=>setMeat(key)} className={`rounded-2xl border-2 px-3 py-2 text-sm font-bold ${meat===key?"border-[#69429a] bg-purple-50":"border-purple-100"}`}>{meatLabels[i]}<span className="mt-1 block text-xs font-normal">{money(holidayBoxPrice(key))}</span></button>)}</div></div>
 <button onClick={fill} disabled={loading||error||!products.length||count===4} className="mb-4 w-full rounded-2xl border-2 border-[#69429a] py-3 font-bold disabled:opacity-40">✨ {labels.auto}</button>
 {loading?<p role="status">{t.loading}</p>:error?<div role="alert">{t.error}<button className="ml-3 underline" onClick={()=>setRetry(n=>n+1)}>{t.retry}</button></div>:<div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-3">{products.map(p=><button key={p.id} onClick={()=>change(p,selected[p.id]?-selected[p.id]:1)} aria-pressed={!!selected[p.id]} className={`relative overflow-hidden rounded-[22px] border-2 bg-white p-2 text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md ${selected[p.id]?"border-[#69429a]":"border-transparent"}`}><div className="overflow-hidden rounded-2xl bg-[#eef0e4]">{p.image?<img src={p.image} alt={p.name} className="aspect-square w-full object-contain p-3 sm:p-2"/>:<div className="flex aspect-square items-center justify-center text-6xl">{icons[p.kind]}</div>}</div><span className={`absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full ${selected[p.id]?"bg-[#69429a] text-white":"bg-white"}`}>{selected[p.id]?<Check size={19}/>:<Plus size={19}/>}</span><h2 className="px-1 pb-2 pt-3 text-sm font-bold leading-5 break-words">{p.name}</h2></button>)}{!products.length&&<p className="col-span-2 p-6 text-center">{t.none}</p>}</div>}
 </section><aside className="fixed inset-x-0 bottom-0 z-40 rounded-t-[28px] border border-purple-100 bg-white p-4 pb-[max(16px,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_#39225818] sm:static sm:rounded-3xl sm:p-5 xl:sticky xl:top-24"><div className="flex justify-between font-extrabold"><h2>{count===4?labels.ready:t.box}</h2><span>{count}/4</span></div><div className="mt-2 flex items-center justify-between"><span className="text-sm text-[#867395]">{t.total} (4)</span><strong className="text-2xl">{money(total)}</strong></div><div className="my-3 grid grid-cols-4 gap-2">{Array.from({length:4},(_,i)=>{const p=chosen[i];return <div key={i} className={`relative flex aspect-square min-w-0 items-center justify-center rounded-2xl border-2 ${p?"border-purple-100 bg-purple-50":"border-dashed border-[#ab95c1]"}`}>{p?<>{p.image?<img src={p.image} alt={p.name} className="h-full w-full rounded-xl object-contain p-1"/>:<span>{icons[p.kind]}</span>}<button aria-label={`${t.remove}: ${p.name}`} onClick={()=>change(p,-1)} className="absolute -right-1 -top-1 rounded-full bg-[#42225f] p-1 text-white"><X size={14}/></button></>:<span className="text-2xl text-[#ab95c1]">{i+1}</span>}</div>})}</div><button disabled={count!==4||loading||error} onClick={add} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#69429a] px-3 py-4 font-bold text-white disabled:bg-[#e6dfed] disabled:text-[#75697f]">{count===4?<><ShoppingBag size={19}/>{t.add}</>:`${labels.more} ${4-count} ${labels.unit}`}</button></aside></div></div><CartDrawer isOpen={open} onClose={()=>setOpen(false)} orderInfo={orderInfo}/></main>;
}
