"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { money, firstDay, today, people, saleSections, summarize, errorText,
  type SaleItem, type FinanceOrder, type Expense, type SaleSection } from "@/lib/finance";
import { AdminSaleCakeCost } from "@/components/admin-sale-cake-cost";
import { costSizeFor,validateCakeCosts,type CakeCostSettings,type CostSize } from "@/lib/cake-cost";
import { AdminSaleImage } from "@/components/admin-sale-image";
import { AdminOrderEdit } from "@/components/admin-order-edit";
import { AdminManualSale } from "@/components/admin-manual-sale";
import { FinancePeriod } from "@/components/finance-period";
function SalesSection({title,count,amount,open,onOpenChange,children}:{title:string;count:number;amount?:number;open:boolean;onOpenChange:(open:boolean)=>void;children:ReactNode}){
  return <details open={open} onToggle={event=>{if(event.target===event.currentTarget)onOpenChange(event.currentTarget.open);}} className="group/sales mb-5 overflow-hidden rounded-3xl bg-white">
    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-5 text-[#69429a] [&::-webkit-details-marker]:hidden"><h2 className="text-lg font-bold">{title}</h2><span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold">{count}</span>{amount!==undefined&&<span className="ml-auto text-sm font-semibold">{money(amount)}</span>}<span aria-hidden="true" className="ml-auto text-lg transition-transform group-open/sales:rotate-180">⌄</span></summary>
    <div className="border-t border-purple-50 p-5">{children}</div>
  </details>;
}
// Reports use the date explicitly chosen in the order; older orders fall back to business_date.
function orderDate(order: FinanceOrder): string {
  const value = order.delivery_info?.deliveryDate;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = new Date(`${value}T00:00:00Z`);
    if (Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value) return value;
  }
  return order.business_date;
}
function compareOrders(a: FinanceOrder, b: FinanceOrder) {
  return orderDate(a).localeCompare(orderDate(b)) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id);
}

function currentMonthEnd() {
  const [year, month] = today().slice(0,7).split("-").map(Number);
  return `${today().slice(0,7)}-${String(new Date(Date.UTC(year,month,0)).getUTCDate()).padStart(2,"0")}`;
}
function CakeDetails({ options }: { options: Record<string,unknown> | null }) {
  if (!options) return null;
  if(options.productKind==="LAYERED_CAKE"&&Array.isArray(options.layers)){
    const decoration=options.decoration as {coating?:string;paws?:boolean;dogPortrait?:boolean;dogTopper?:boolean;christmasTree?:boolean;pattern?:string;patternColor?:string;creamColor?:string;seasonal?:string;customRequest?:string;nameText?:boolean;petName?:string;creamType?:string;fillBetween?:boolean;sideBones?:boolean;topBones?:boolean;topRuffles?:boolean}|undefined;
    const topping=options.topping as Record<string,unknown>|undefined;
    return <div className="mt-3 space-y-2">{options.layers.map((raw,index)=>{const part=raw as Record<string,unknown>;return <div key={index} className="rounded-xl bg-purple-50 p-3"><strong className="text-xs">Շերտ {index+1} · {String(part.name||"")}</strong><div className="mt-2">{typeof part.image==="string"&&<AdminSaleImage image={part.image} name={String(part.name||`Շերտ ${index+1}`)}/>}</div><CakeDetails options={{...part,productKind:undefined}}/></div>;})}{!!topping?.id&&<div className="rounded-xl border border-purple-100 p-3"><strong className="text-xs">Վերևի դիզայն · {String(topping.name||"")}</strong>{typeof topping.image==="string"&&<div className="mt-2"><AdminSaleImage image={topping.image} name={String(topping.name||"Դիզայն")}/></div>}</div>}{decoration&&<div className="rounded-xl bg-purple-50 p-3 text-xs"><strong>Դիզայնի մասեր · {money(Number(options.decorationPrice??0))}</strong><p>{decoration.coating==='FULL'?'Ամբողջությամբ կրեմապատ':decoration.coating==='TOP'?'Կրեմ՝ միայն վերևում':'Առանց արտաքին կրեմի'}{decoration.nameText&&!decoration.dogPortrait&&!decoration.dogTopper?' · Միայն անունը':''}{decoration.christmasTree?' · Տոնածառ':''}{decoration.petName&&decoration.nameText?` · ${decoration.petName}`:''}{decoration.creamType==='DAIRY'&&decoration.creamColor?` · Կրեմի երանգ՝ ${decoration.creamColor}`:''}{decoration.fillBetween?` · Կրեմ շերտերի արանքում՝ ${decoration.creamType??''}`:''}{decoration.sideBones?' · Ոսկորներ կողքերին':''}{decoration.topBones?' · Փոքր ոսկորներ վերևում':''}{decoration.topRuffles?' · Ռյուշեր վերևի եզրին':''}{decoration.seasonal==='SNOWFLAKES'?' · Ձյան փաթիլներ':decoration.seasonal==='TREES'?' · Փոքր տոնածառեր':decoration.seasonal==='HEARTS'?' · Սրտիկներ':''}{decoration.paws?' · Թաթիկներ կողքերին':''}{decoration.dogPortrait?' · Շունիկի պատկեր՝ վերևում':''}{decoration.dogTopper?' · Շան թղթե պատկեր և փոքր տորթ':''}{decoration.pattern==='RUFFLES'?' · Կրեմային ծալքեր':decoration.pattern==='SHELLS'?' · Ծավալուն խեցիներ':decoration.pattern==='GARLAND'?' · Ալիքաձև եզրազարդ':decoration.pattern==='CONFETTI'?' · Գունավոր գծիկներ':''}{decoration.patternColor?` · Նախշի գույն՝ ${{AUTO:'Ավտոմատ',WHITE:'Սպիտակ',LILAC:'Մանուշակագույն',ROSE:'Վարդագույն',SAGE:'Կանաչ',BERRY:'Կարմիր',GOLD:'Դեղին'}[decoration.patternColor]??decoration.patternColor}`:''}</p>{decoration.customRequest&&<p className="mt-2 whitespace-pre-wrap">Անհատական դիզայն · գինը ճշտել առանձին․ {decoration.customRequest}</p>}</div>}</div>;
  }
  if (options.productKind === "DONUT_BOX" && Array.isArray(options.donuts)) {
    return <div className="mt-2 space-y-2">{options.donuts.map((piece,index)=><div key={index} className="rounded-lg bg-purple-50 p-2"><p className="text-xs font-semibold">🍩 Դոնաթ {index+1}</p>{typeof piece?.donutVariantImage==="string"&&<div className="mt-2"><AdminSaleImage image={piece.donutVariantImage} name={piece.donutVariantName||`Դոնաթ ${index+1}`}/></div>}<CakeDetails options={piece as Record<string,unknown>}/></div>)}<CakeDetails options={{...options,productKind:undefined,donuts:undefined,cakeType:undefined,creamType:undefined,selectedVegetables:undefined,selectedAnimal:undefined}}/></div>;
  }
  const labels: Record<string,string> = { donutVariantName:"Դոնաթի տեսակ", notes:"Մանրամասներ", cakeType:"Տեսակ",creamType:"Կրեմ",selectedAnimal:"Միս",selectedVegetables:"Բաղադրիչներ",designType:"Դիզայն",petName:"Կենդանու անուն",customText:"Գրվածք" };
  const values: Record<string,string> = { MEAT:"Մսային", FRUIT:"Մրգային", VEGETABLES:"Բանջարեղենային", DAIRY:"Կաթնային", PLANTBASEDMILK:"Բուսական կաթով", PLANTBASED:"Բուսական", CHICKEN:"Հավ",BEEF:"Տավար",LAMB:"Գառ",TURKEY:"Հնդկահավ",SALMON:"Սաղմոն",STANDARD:"Ստանդարտ",CUSTOM_PHOTO:"Լուսանկարով",CUSTOM_TEXT:"Անհատական գրվածք",NAME_TEXT:"Անունով", POTATO:"Կարտոֆիլ",CARROT:"Գազար",BROCCOLI:"Բրոկոլի",PUMPKIN:"Դդում",PEPPER:"Պղպեղ",ZUCCHINI:"Դդմիկ",CAULIFLOWER:"Ծաղկակաղամբ",SWEET_POTATO:"Բատատ",SPINACH:"Սպանախ",RICE:"Բրինձ",WHEAT:"Ցորեն",OATS:"Վարսակ",APPLE:"Խնձոր",BANANA:"Բանան",PEAR:"Տանձ",ELDERBERRY:"Թանթրվենի",STRAWBERRY:"Ելակ",MANGO:"Մանգո" };
  return <dl className="mt-2 space-y-1 text-xs text-gray-500">{Object.entries(labels).map(([key,label])=>{
    const value=options[key]; if (value===undefined || value===null || value==="") return null;
    const text=Array.isArray(value)?value.map(x=>values[String(x)]||String(x)).join(", "):values[String(value)]||String(value);
    return <div key={key}><dt className="inline font-medium">{label}: </dt><dd className="inline">{text}</dd></div>;
  })}{options.customImageAttached === true && <div>Լուսանկարը կցված է պատվերում</div>}
    {typeof options.customImage === "string" && /^https?:\/\//.test(options.customImage) &&
      <div><a href={options.customImage} target="_blank" rel="noopener noreferrer" className="text-[#69429a] underline">Բացել կցված լուսանկարը</a></div>}
  </dl>;
}
const sourceNames: Record<string,string> = { instagram:"Instagram",phone:"Հեռախոս",whatsapp:"WhatsApp",telegram:"Telegram",in_person:"Տեղում",other:"Այլ",website:"Կայք" };
function sourceName(order:FinanceOrder) {
  const source=order.delivery_info?.source;
  return typeof source==="string" ? sourceNames[source] || source : "Կայք";
}
function CustomerDetails({order}:{order:FinanceOrder}) {
  const info=order.delivery_info ?? {};
  return <dl className="mt-3 space-y-2 text-sm text-gray-600">
    <div><dt className="inline font-medium">Հեռախոս՝ </dt><dd className="inline">{order.phone || "Չի նշվել"}</dd></div>
    <div><dt className="inline font-medium">Ամիս՝ </dt><dd className="inline">{String(info.month || orderDate(order).slice(0,7))}</dd></div>
    <div><dt className="inline font-medium">Հասցե՝ </dt><dd className="inline">{String(info.deliveryAddress || "Չի նշվել")}</dd></div>
    <div><dt className="inline font-medium">Ազգություն՝ </dt><dd className="inline">{String(info.nationality || "Չի նշվել")}</dd></div>
    <div><dt className="inline font-medium">Աղբյուր՝ </dt><dd className="inline">{sourceName(order)}</dd></div>
    <div><dt className="inline font-medium">Տորթերի արժեք՝ </dt><dd className="inline">{money(Number(order.cake_total)+Number(order.available_total))}</dd></div>
    <div><dt className="inline font-medium">Փարթի շոփ՝ </dt><dd className="inline">{money(Number(order.party_total))}</dd></div>
    <div><dt className="inline font-medium">Առաքում՝ </dt><dd className="inline">{money(Number(order.delivery_fee))}</dd></div>
    <div><dt className="inline font-medium">Ընդհանուր գին՝ </dt><dd className="inline font-bold text-[#69429a]">{money(Number(order.product_total)+Number(order.delivery_fee))}</dd></div>
    {info.promo_code&&typeof info.promo_code==='object'?<div className="rounded-xl bg-green-50 p-3"><dt className="font-bold">Պրոմո կոդ · {String((info.promo_code as {code?:string}).code||'')}</dt><dd>Զեղչ՝ {Number((info.promo_code as {percent?:number}).percent)}% · {money(Number((info.promo_code as {discount?:number}).discount||0))}</dd></div>:null}
    {info.gift_card&&typeof info.gift_card==='object'?<div className="rounded-xl bg-purple-50 p-3"><dt className="font-bold">Նվեր քարտ · {String((info.gift_card as {card_number?:string}).card_number||'')}</dt><dd>Նվեր քարտով՝ {money(Number((info.gift_card as {amount?:number;authorized_amount?:number}).amount??(info.gift_card as {authorized_amount?:number}).authorized_amount??0))} · Մնաց վճարել՝ {money(Math.max(0,Number(order.product_total)+Number(order.delivery_fee)-Number((info.gift_card as {amount?:number;authorized_amount?:number}).amount??(info.gift_card as {authorized_amount?:number}).authorized_amount??0)))}</dd></div>:null}
    {info.notes ? <div><dt className="inline font-medium">Նշումներ՝ </dt><dd className="inline">{String(info.notes)}</dd></div> : null}
  </dl>;
}
export function AdminSales() {
  const [expanded,setExpanded]=useState<Record<string,boolean>>({});
  const setSectionOpen=(key:string,open:boolean)=>setExpanded(old=>old[key]===open?old:{...old,[key]:open});
  const [view,setView]=useState<"sales"|"trash">("sales");
  const [trash,setTrash]=useState<{order:FinanceOrder;item:SaleItem;index:number}[]>([]);
  const [deliveryTrash,setDeliveryTrash]=useState<FinanceOrder[]>([]);
  const [editingItem,setEditingItem]=useState<number|undefined>();
  const [manualOpen,setManualOpen]=useState(false);
  const [cakeCosts,setCakeCosts]=useState<CakeCostSettings|null>(null);
  const [catalogSizes,setCatalogSizes]=useState<Record<string,CostSize>>({});
  const [catalogImages,setCatalogImages]=useState<Record<string,string>>({});
  const [editing,setEditing]=useState<FinanceOrder|null>(null);
  const [notice,setNotice]=useState("");
  const [from,setFrom]=useState(firstDay); const [to,setTo]=useState(currentMonthEnd);
  const [orders,setOrders]=useState<FinanceOrder[]>([]); const [expenses,setExpenses]=useState<Expense[]>([]);
  const [loading,setLoading]=useState(true); const [error,setError]=useState("");
  const [busy,setBusy]=useState(false); const lock=useRef(false); const generation=useRef(0);
  const load=useCallback(async()=>{
    const version=++generation.current;setLoading(true);setError("");
    try {
      if (!from || !to || from>to) throw new Error("Ընտրիր ճիշտ ժամանակահատված։");
      const allOrders: FinanceOrder[]=[];const allExpenses: Expense[]=[];
      for (let offset=0;;offset+=500) {
        const {data,error}=await supabase.from("finance_orders").select("id,created_at,business_date,sold_at,status,phone,delivery_info,items,delivery_fee,product_total,cake_total,party_total,available_total,updated_at,delivery_trash")
          .order("created_at",{ascending:true}).order("id").range(offset,offset+499);
        if(error)throw error;allOrders.push(...(data??[]) as FinanceOrder[]);if(!data||data.length<500)break;
      }
      for(let offset=0;;offset+=500){
        const {data,error}=await supabase.from("finance_expenses").select("*").gte("expense_date",from).lte("expense_date",to).order("id").range(offset,offset+499);
        if(error)throw error;allExpenses.push(...(data??[]) as Expense[]);if(!data||data.length<500)break;
      }
      const images:Record<string,string>={};
      const sizes:Record<string,CostSize>={};
      const {data:costRow,error:costError}=await supabase.from("finance_cake_cost_settings").select("settings").eq("id",true).single();
      if(!costError&&costRow){try{validateCakeCosts(costRow.settings);if(version===generation.current)setCakeCosts(costRow.settings);}catch{if(version===generation.current)setCakeCosts(null);}}
      const missingIds=[...new Set(allOrders.filter(order=>orderDate(order)>=from&&orderDate(order)<=to||order.items.some(item=>item.deleted_at)).flatMap(order=>order.items)
        .filter(item=>(!item.image||(item.section!=="party"&&!item.options?.cakeSize))&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.product_id)).map(item=>item.product_id))];
      for(let offset=0;offset<missingIds.length;offset+=200){
        const {data,error}=await supabase.from("catalog_products").select("id,image_path,cake_size,product_kind").in("id",missingIds.slice(offset,offset+200));
        if(error){console.error("Sales image lookup failed:",error.code);break;}
        for(const row of data??[]){if(row.image_path)images[row.id]=/^https?:\/\//i.test(row.image_path)?row.image_path:supabase.storage.from("catalog-images").getPublicUrl(row.image_path).data.publicUrl;const size=costSizeFor(row.product_kind==="DONUT_BOX"?"DONUT_BOX":row.cake_size);if(size)sizes[row.id]=size;}
      }
      if(version===generation.current){setCatalogImages(images);setCatalogSizes(sizes);}
      if(version===generation.current){setDeliveryTrash(allOrders.filter(order=>order.delivery_trash));setTrash(allOrders.flatMap(order=>order.items.map((item,index)=>({order,item,index}))).filter(row=>row.item.deleted_at).sort((a,b)=>String(b.item.deleted_at).localeCompare(String(a.item.deleted_at))));setOrders(allOrders.filter(order => orderDate(order) >= from && orderDate(order) <= to).sort(compareOrders));setExpenses(allExpenses);}
    }catch(error){if(version===generation.current){setError(errorText(error));setOrders([]);setExpenses([]);setTrash([]);setDeliveryTrash([]);}}
    finally{if(version===generation.current)setLoading(false);}
  },[from,to]);
  useEffect(()=>{void load();return()=>{generation.current+=1;};},[load]);
  function editOrder(order:FinanceOrder,index?:number){setManualOpen(false);setEditingItem(index);setEditing(order);window.scrollTo({top:0,behavior:"smooth"});}
  async function changeStatus(order:FinanceOrder,status:"sold"|"cancelled"){
    if(lock.current || !confirm(status==="sold"?"Հաստատե՞լ, որ պատվերն իրականում վաճառվել է։ Ստուգիր ապրանքներն ու գները։":"Չեղարկե՞լ պատվերը և հանել վաճառքի հաշվարկից։"))return;
    lock.current=true;setBusy(true);setError("");
    try{const {error}=await supabase.rpc("set_finance_order_status",{p_id:order.id,p_status:status});if(error)throw error;await load();}
    catch(error){setError(errorText(error));}finally{lock.current=false;setBusy(false);}
  }
  async function trashItem(order:FinanceOrder,index:number,trashed:boolean){
    if(lock.current)return;
    if(trashed&&!confirm(`«${order.items[index].name}» ապրանքը տեղափոխե՞լ աղբաման։ Այն կարելի է վերականգնել։`))return;
    lock.current=true;setBusy(true);setError("");setNotice("");
    try{
      const {error}=await supabase.rpc("set_finance_item_trashed",{p_id:order.id,p_item_index:index,p_trashed:trashed,p_expected_updated_at:order.updated_at});
      if(error)throw error;
      setEditing(null);await load();setNotice(trashed?"Ապրանքը տեղափոխվեց աղբաման։":"Ապրանքը վերականգնվեց իր պատվերում։");
    }catch(error){setError(errorText(error));}finally{lock.current=false;setBusy(false);}
  }
  async function trashDelivery(order:FinanceOrder,trashed:boolean){
    if(lock.current||trashed&&!confirm("Առաքումը տեղափոխե՞լ աղբաման։ Գումարը հնարավոր կլինի վերականգնել։"))return;
    lock.current=true;setBusy(true);setError("");setNotice("");
    try{
      const {error}=await supabase.rpc("set_finance_delivery_trashed",{p_id:order.id,p_trashed:trashed,p_expected_updated_at:order.updated_at});
      if(error)throw error;setEditing(null);await load();setNotice(trashed?"Առաքումը տեղափոխվեց աղբաման։":"Առաքումը վերականգնվեց։");
    }catch(error){setError(errorText(error));}finally{lock.current=false;setBusy(false);}
  }
  function manualSaved(date:string) {
    setManualOpen(false);
    setNotice(`Վաճառքը պահպանվեց՝ ${date}։`);
    if(date<from||date>to){
      setFrom(`${date.slice(0,7)}-01`);
      const [year,month]=date.slice(0,7).split("-").map(Number);
      setTo(`${date.slice(0,7)}-${String(new Date(Date.UTC(year,month,0)).getUTCDate()).padStart(2,"0")}`);
    }else void load();
  }
  const summary=summarize(orders,expenses,catalogSizes);
  const sold=orders.filter(order=>order.status==="sold");
  const pending=orders.filter(order=>order.status==="pending");
  const personTotal=(person:string)=>expenses.filter(x=>x.person===person).reduce((sum,x)=>sum+Math.round(Number(x.amount)*100),0)/100;
  return <>
    <div className="mb-5 flex flex-wrap gap-3"><button type="button" disabled={busy} onClick={()=>{setView("sales");setEditing(null);}} className={`rounded-xl px-5 py-3 ${view==="sales"?"bg-[#69429a] text-white":"bg-white text-[#69429a]"}`}>Վաճառքներ</button><button type="button" disabled={busy} onClick={()=>{setView("trash");setManualOpen(false);setEditing(null);setNotice("");}} className={`rounded-xl px-5 py-3 ${view==="trash"?"bg-[#69429a] text-white":"bg-white text-[#69429a]"}`}>Աղբաման · {trash.length+deliveryTrash.length}</button></div>
    {view==="sales"&&<button type="button" disabled={busy} onClick={()=>{setManualOpen(value=>!value);setEditing(null);setNotice("");}}
      className="mb-5 rounded-xl bg-[#69429a] px-5 py-3 font-semibold text-white disabled:opacity-50">
      {manualOpen?"Փակել ավելացման ձևը":"+ Ձեռքով ավելացնել վաճառք"}
    </button>}
    {manualOpen&&<AdminManualSale onSaved={manualSaved} onCancel={()=>setManualOpen(false)} onBusyChange={setBusy}/>}
    {editing&&<AdminOrderEdit key={`${editing.id}-${editingItem}`} initialItemIndex={editingItem} catalogSizes={catalogSizes} order={editing} onBusyChange={setBusy} onCancel={()=>setEditing(null)} onSaved={date=>{setEditing(null);manualSaved(date);setNotice("Պատվերի փոփոխությունները պահպանվեցին։");}}/>}
    {notice&&<p role="status" className="mb-4 rounded-xl bg-green-50 p-4 text-green-800">{notice}</p>}
    {view==="sales"&&<FinancePeriod disabled={busy} from={from} to={to} onFrom={setFrom} onTo={setTo}/>}
    {view==="sales"&&<p className="mb-4 text-sm text-gray-500">Վաճառքներն ու պատվերները դասավորված են նշված ստացման/առաքման ամսաթվով՝ հնից դեպի նորը։ Ժամանակահատվածի ֆիլտրը և իտոգները նույնպես այդ ամսաթվով են։ Եթե ամսաթիվը բացակայում է՝ օգտագործվում է հաշվառման օրը։</p>}
    <button disabled={loading||busy} onClick={()=>void load()} className="mb-4 rounded-xl bg-white px-5 py-3 text-[#69429a] disabled:opacity-50">Թարմացնել</button>
    {error&&<p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
    {loading?<p role="status">Բեռնվում է…</p>:!error&&<>
      {view==="sales"?<>
      <SalesSection title="Սպասող պատվերներ" count={pending.length} open={!!expanded.pending} onOpenChange={open=>setSectionOpen("pending",open)}>
        <p className="mt-2 text-sm text-gray-500">Մեսսենջերի բացումը դեռ վաճառք չէ։ Հաստատիր միայն իրական վաճառքը։ Սպասող և չեղարկված պատվերները չեն մտնում իտոգի մեջ։</p>
        {pending.length===0&&<p className="mt-4 text-gray-500">Այս ժամանակահատվածում սպասող պատվերներ չկան։</p>}
        {pending.map(order=><details key={order.id} className="mt-4 rounded-xl border p-4"><summary className="cursor-pointer font-semibold">
          {orderDate(order)} · {order.phone} · {money(Number(order.product_total)+Number(order.delivery_fee))}</summary>
          <p className="mt-3 break-all text-xs text-gray-500">Պատվեր՝ {order.id}</p>
          {order.items.map((item,index)=>!item.deleted_at&&<div key={index} className="mt-3 flex items-start gap-3 border-b pb-3"><AdminSaleImage image={item.image||catalogImages[item.product_id]} name={item.name}/><div className="min-w-0"><p>{item.name} × {item.quantity} · {money(Number(item.unit_price)*item.quantity)}</p>
            {item.section==="cake"&&<CakeDetails options={item.options}/>}<AdminSaleCakeCost item={item} settings={cakeCosts} size={catalogSizes[item.product_id]??null}/></div></div>)}
          <div className="mt-3 grid gap-2 rounded-xl bg-purple-50 p-3 text-sm sm:grid-cols-3"><p>Տորթեր՝ {money(Number(order.cake_total)+Number(order.available_total))}</p><p>Փարթի շոփ՝ {money(Number(order.party_total))}</p><p>Առաքում՝ {money(Number(order.delivery_fee))}</p></div>
          <dl className="mt-3 text-sm text-gray-600">{Object.entries({deliveryDate:"Ամսաթիվ",deliveryTime:"Ժամ",deliveryAddress:"Հասցե",paymentMethod:"Վճարում",deliveryOption:"Ստացման եղանակ"}).map(([key,label])=>
            order.delivery_info[key]?<div key={key}><dt className="inline">{label}: </dt><dd className="inline">{String(order.delivery_info[key])}</dd></div>:null)}</dl>
          {!!order.delivery_info.promo_code&&<div className="mt-3 rounded-xl bg-green-50 p-3 text-sm">Պրոմո կոդ՝ {String((order.delivery_info.promo_code as {code?:string}).code||'')} · {Number((order.delivery_info.promo_code as {percent?:number}).percent)}% · −{money(Number((order.delivery_info.promo_code as {discount?:number}).discount||0))}</div>}
          {!!order.delivery_info.gift_card&&<div className="mt-3 rounded-xl bg-purple-50 p-3 text-sm">Նվեր քարտ՝ {String((order.delivery_info.gift_card as {card_number?:string}).card_number||'')} · {money(Number((order.delivery_info.gift_card as {authorized_amount?:number}).authorized_amount||0))}։ Գանձումը կկատարվի վաճառքը հաստատելիս։</div>}
          <div className="mt-4 flex flex-wrap gap-3"><button disabled={busy} onClick={()=>editOrder(order)} className="rounded-xl border border-purple-200 px-4 py-3 text-[#69429a] disabled:opacity-50">Խմբագրել պատվերը</button><button disabled={busy} onClick={()=>void changeStatus(order,"sold")} className="rounded-xl bg-green-600 px-4 py-3 text-white disabled:opacity-50">Հաստատել վաճառքը</button>
            <button disabled={busy} onClick={()=>void changeStatus(order,"cancelled")} className="rounded-xl border border-red-200 px-4 py-3 text-red-600 disabled:opacity-50">Չեղարկել</button></div>
        </details>)}
      </SalesSection>
      {(Object.keys(saleSections) as SaleSection[]).map(section=>{
        const lines=sold.flatMap(order=>order.items.map((item,index)=>({item,index,order}))).filter(row=>!row.item.deleted_at&&row.item.section===section);
        return <SalesSection key={section} title={saleSections[section]} count={lines.length} amount={summary.totals[section]} open={!!expanded[section]} onOpenChange={open=>setSectionOpen(section,open)}>
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b">
            {["Ստացման/առաքման ամսաթիվ","Ապրանք","Քանակ","Միավորի գին","Ընդամենը",...(section==="party"?["Ինքնարժեք / հատ"]:[]),"Գործողություններ"].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>
            {lines.map(({item,index,order})=><tr key={`${order.id}-${index}`} className="border-b"><td className="whitespace-nowrap p-3">{orderDate(order)}</td>
              <td className="min-w-64 p-3"><div className="flex items-start gap-3"><AdminSaleImage image={item.image||catalogImages[item.product_id]} name={item.name}/><div className="min-w-0"><p className="font-semibold">{item.name}</p>{section==="cake"&&<CakeDetails options={item.options}/>}<AdminSaleCakeCost item={item} settings={cakeCosts} size={catalogSizes[item.product_id]??null}/></div></div></td>
              <td className="p-3">{item.quantity}</td><td className="whitespace-nowrap p-3">{money(Number(item.unit_price))}</td>
              <td className="whitespace-nowrap p-3">{money(Math.round(Number(item.unit_price)*100)*item.quantity/100)}</td>
              {section==="party"&&<td className="whitespace-nowrap p-3">{item.unit_cost===null?"Նշված չէ":money(Number(item.unit_cost))}</td>}<td className="p-3"><div className="flex flex-col gap-2"><button type="button" disabled={busy} onClick={()=>editOrder(order,index)} className="rounded-xl border border-purple-200 px-3 py-2 text-[#69429a] disabled:opacity-40">Խմբագրել</button><button type="button" disabled={busy} onClick={()=>void trashItem(order,index,true)} className="whitespace-nowrap rounded-xl border border-red-100 px-3 py-2 text-red-600 disabled:opacity-40">Տեղափոխել աղբաման</button></div></td></tr>)}
          </tbody></table></div>
          {lines.length===0&&<p className="p-4 text-gray-500">Վաճառք չկա։</p>}
          <p className="mt-4 rounded-xl bg-purple-50 p-4 text-lg font-bold">Բաժնի ընդհանուր՝ {money(summary.totals[section])}</p>
        </SalesSection>;
      })}
      <SalesSection title="Առաքումներ" count={sold.filter(order=>Number(order.delivery_fee)>0).length} amount={summary.delivery} open={!!expanded.delivery} onOpenChange={open=>setSectionOpen("delivery",open)}>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b">
          {["Ամսաթիվ","Հեռախոս","Աղբյուր","Հասցե","Առաքման գումար","Գործողություններ"].map(label=><th key={label} className="p-3">{label}</th>)}
        </tr></thead><tbody>{sold.filter(order=>Number(order.delivery_fee)>0).map(order=><tr key={order.id} className="border-b">
          <td className="whitespace-nowrap p-3">{orderDate(order)}</td><td className="p-3">{order.phone||"Չի նշվել"}</td>
          <td className="p-3">{sourceName(order)}</td><td className="p-3">{String(order.delivery_info?.deliveryAddress||"Չի նշվել")}</td>
          <td className="whitespace-nowrap p-3">{money(Number(order.delivery_fee))}</td><td className="p-3"><div className="flex flex-col gap-2"><button type="button" disabled={busy} onClick={()=>editOrder(order,-1)} className="rounded-xl border border-purple-200 px-3 py-2 text-[#69429a]">Խմբագրել</button><button type="button" disabled={busy} onClick={()=>void trashDelivery(order,true)} className="whitespace-nowrap rounded-xl border border-red-100 px-3 py-2 text-red-600">Տեղափոխել աղբաման</button></div></td></tr>)}</tbody></table></div>
        {!sold.some(order=>Number(order.delivery_fee)>0)&&<p className="p-4 text-gray-500">Առաքման գումարներ չկան։</p>}
        <p className="mt-4 rounded-xl bg-purple-50 p-4 text-lg font-bold">Առաքումների ընդհանուր՝ {money(summary.delivery)}</p>
      </SalesSection>
      <section className="rounded-3xl bg-white p-6"><h2 className="mb-5 text-2xl font-bold">Ընդհանուր արդյունք</h2>
        <dl className="space-y-3">{[
          ["Ապրանքների ընդհանուր հասույթ",summary.revenue], ["Առաքման համար գանձված",summary.delivery],
          ["Ընդհանուր մուտք՝ ապրանքներ և առաքում",summary.revenue+summary.delivery],
          [`${people.mkho} · բոլոր ծախսերը`,personTotal("mkho")],[`${people.diana} · բոլոր ծախսերը`,personTotal("diana")],
          ["Ընդհանուր վճարված ծախսեր",summary.allExpenses], ["Դրանցից՝ գործառնական",summary.operating],
          ["Վաճառված PartyShop-ի հայտնի ինքնարժեք",summary.partyCost],
          ["Տորթերի պատրաստման հաշվարկային ծախս",summary.preparation],
          ["Հաշվարկային արդյունք՝ հասույթ − ինքնարժեք − պատրաստում − գործառնական ծախսեր",summary.result],
          ["Դրամական տարբերություն՝ հասույթ + առաքում − բոլոր ծախսերը",summary.cashResult],
        ].map(([label,value])=><div key={String(label)} className="flex flex-wrap justify-between gap-3 border-b py-3"><dt>{label}</dt><dd className="font-bold text-[#69429a]">{money(Number(value))}</dd></div>)}</dl>
        <p className="mt-5 text-sm text-gray-600">Հաշվարկները դրամով են։ Առաքման գումարը առանձնացված է ապրանքի հասույթից։ Տորթերի մթերքների ու փաթեթավորման ծախսերը մուտքագրիր «Գործառնական ծախս» տեսակով։ Հաշվարկային արդյունքը վերջնական զուտ շահույթ չէ, եթե բոլոր ծախսերը գրանցված չեն։</p>
        {summary.missingPreparation>0&&<p className="mt-4 rounded-xl bg-amber-50 p-4 text-amber-800">{summary.missingPreparation} տորթի չափը կամ դոնաթի քանակը նշված չէ․ պատրաստման հաշվարկը թերի է։</p>}
        <p className="mt-3 text-xs text-gray-500">Պատրաստման գումարը հաշվարկում հանվում է ավտոմատ․ նույն գումարը գործառնական ծախսերում մի կրկնիր։ Դրամական մուտքն ու վճարված ծախսերը չեն փոխվում։</p>
        {summary.missingCost>0&&<p role="status" className="mt-4 rounded-xl bg-amber-50 p-4 text-amber-800">{summary.missingCost} վաճառված PartyShop ապրանքի ինքնարժեքը նշված չէ․ արդյունքը նախնական է։</p>}
      </section>
      {sold.length>0&&<SalesSection title="Վաճառված պատվերների տվյալներ" count={sold.length} open={!!expanded.orders} onOpenChange={open=>setSectionOpen("orders",open)}>
        <div className="mb-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b">
          {["Ամսաթիվ","Հեռ․","Ամիս","Գին՝ առաքումով","Հասցե","Ազգություն","Աղբյուր"].map(label=><th key={label} className="whitespace-nowrap p-3">{label}</th>)}
        </tr></thead><tbody>{sold.map(order=><tr key={order.id} className="border-b">
          <td className="whitespace-nowrap p-3">{orderDate(order)}</td><td className="whitespace-nowrap p-3">{order.phone||"Չի նշվել"}</td>
          <td className="whitespace-nowrap p-3">{String(order.delivery_info?.month||orderDate(order).slice(0,7))}</td>
          <td className="whitespace-nowrap p-3">{money(Number(order.product_total)+Number(order.delivery_fee))}</td>
          <td className="min-w-40 p-3">{String(order.delivery_info?.deliveryAddress||"Չի նշվել")}</td>
          <td className="p-3">{String(order.delivery_info?.nationality||"Չի նշվել")}</td><td className="p-3">{sourceName(order)}</td>
        </tr>)}</tbody></table></div>
        {sold.map(order=><details key={order.id} className="mt-3 rounded-xl border p-4">
          <summary className="cursor-pointer font-semibold">{orderDate(order)} · {sourceName(order)} · {order.phone||"Հեռախոսը նշված չէ"} · {money(Number(order.product_total)+Number(order.delivery_fee))}</summary>
          <CustomerDetails order={order}/>
          <p className="mt-3 break-all text-xs text-gray-400">Պատվեր՝ {order.id}</p>
          {order.items.map((item,index)=>!item.deleted_at&&<div key={index} className="mt-3 flex items-start gap-3 border-t pt-3 text-sm"><AdminSaleImage image={item.image||catalogImages[item.product_id]} name={item.name}/><div className="min-w-0"><p>{item.name} × {item.quantity} · {money(Number(item.unit_price)*item.quantity)}</p><CakeDetails options={item.options}/><AdminSaleCakeCost item={item} settings={cakeCosts} size={catalogSizes[item.product_id]??null}/></div></div>)}
          <button disabled={busy} onClick={()=>editOrder(order)} className="mr-4 mt-4 rounded-xl border border-purple-200 px-4 py-2 text-sm text-[#69429a] disabled:opacity-50">Խմբագրել պատվերը</button>
          <button disabled={busy} onClick={()=>void changeStatus(order,"cancelled")} className="mt-4 text-sm text-red-600 disabled:opacity-50">Չեղարկել վաճառքը</button>
        </details>)}
      </SalesSection>}
      <p className="mt-5 text-sm text-gray-500">Չեղարկված պատվերներ՝ {orders.filter(x=>x.status==="cancelled").length}։ Ցուցակի ամսաթիվը պատվերում նշված ստացման/առաքման օրն է։</p>
      </>:<section className="rounded-3xl bg-white p-5"><h2 className="text-xl font-bold text-[#69429a]">Աղբաման</h2><p className="mt-2 text-sm text-gray-500">Բոլոր ամսաթվերի հեռացված ապրանքները։ Այստեղից կարելի է միայն վերականգնել․ վերջնական ջնջում չկա։ Ապրանքներն ու առաքումները վերականգնվում են առանձին։</p>{!trash.length&&!deliveryTrash.length&&<p className="mt-5 text-gray-500">Աղբամանը դատարկ է։</p>}<div className="mt-4 space-y-3">{trash.map(({order,item,index})=><article key={`${order.id}-${index}`} className="flex flex-wrap items-start gap-4 rounded-2xl border border-purple-100 p-4"><AdminSaleImage image={item.image||catalogImages[item.product_id]} name={item.name}/><div className="min-w-0 flex-1"><h3 className="font-semibold">{item.name} × {item.quantity}</h3><p className="text-sm text-gray-500">{orderDate(order)} · {money(Number(item.unit_price)*item.quantity)}</p><p className="mt-1 text-xs text-gray-400">Հեռացվել է՝ {new Date(item.deleted_at!).toLocaleString("hy-AM",{timeZone:"Asia/Yerevan"})}</p><CakeDetails options={item.options}/></div><button type="button" disabled={busy} onClick={()=>void trashItem(order,index,false)} className="rounded-xl bg-[#69429a] px-4 py-2 text-white disabled:opacity-40">Վերականգնել</button></article>)}{deliveryTrash.map(order=><article key={`delivery-${order.id}`} className="flex flex-wrap items-start gap-4 rounded-2xl border border-purple-100 p-4"><div className="flex-1"><h3 className="font-semibold">Առաքում · {money(Number(order.delivery_trash!.amount))}</h3><p className="text-sm text-gray-500">{orderDate(order)} · {order.phone} · {String(order.delivery_info.deliveryAddress||"")}</p><p className="mt-1 text-xs text-gray-400">Հեռացվել է՝ {new Date(order.delivery_trash!.deleted_at).toLocaleString("hy-AM",{timeZone:"Asia/Yerevan"})}</p></div><button type="button" disabled={busy} onClick={()=>void trashDelivery(order,false)} className="rounded-xl bg-[#69429a] px-4 py-2 text-white disabled:opacity-40">Վերականգնել</button></article>)}</div></section>}

    </>}
  </>;
}
