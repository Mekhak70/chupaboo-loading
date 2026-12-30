"use client";

import { trackProductView } from "@/lib/product-view";
import { useState, useEffect } from "react";
import { Gift, Check, ShoppingBag, QrCode, Mail, ArrowUpRight, PawPrint, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useCart } from "@/components/cart-context";
import { CartDrawer } from "@/components/CartDrawer";
import { GiftCardPreview } from "@/components/gift-card-preview";

const copy = {
  hy: { title:"ՆՎԻՐԻՐ ՄԻ ՔԻՉ ՉՈՒՊԱԲՈՒ", subtitle:"Փոքրիկ ուրախություն՝ մեծ սիրով։ Ընտրիր նվեր քարտի արժեքը։", card:"Նվեր քարտ", amount:"Ընտրիր արժեքը", custom:"Կամ գրիր քո գումարը", range:"5,000–50,000 դրամ", add:"Ավելացնել զամբյուղ", note:"Քարտի ստացումն ու օգտագործումը կճշտենք պատվերը հաստատելիս։", error:"Ընտրիր 5,000–50,000 դրամի ամբողջ գումար։", currency:"դրամ", added:"Ավելացված է" },
  en: { title:"Give a little Chupaboo", subtitle:"A little joy, a lot of love. Choose your gift card value.", card:"Gift card", amount:"Choose an amount", custom:"Or enter your amount", range:"5,000–50,000 AMD", add:"Add to cart", note:"We’ll arrange how to receive and use the card when confirming your order.", error:"Enter a whole amount from 5,000 to 50,000 AMD.", currency:"AMD", added:"Added" },
  ru: { title:"Подари немного Chupaboo", subtitle:"Маленькая радость с большой любовью. Выбери номинал карты.", card:"Подарочная карта", amount:"Выбери сумму", custom:"Или введи свою сумму", range:"5 000–50 000 драм", add:"Добавить в корзину", note:"Получение и использование карты уточним при подтверждении заказа.", error:"Введи целую сумму от 5 000 до 50 000 драм.", currency:"драм", added:"Добавлено" },
  pl: { title:"Podaruj odrobinę Chupaboo", subtitle:"Mała radość, wielka miłość. Wybierz wartość karty.", card:"Karta podarunkowa", amount:"Wybierz kwotę", custom:"Lub wpisz własną kwotę", range:"5 000–50 000 AMD", add:"Dodaj do koszyka", note:"Odbiór i wykorzystanie karty ustalimy przy potwierdzeniu zamówienia.", error:"Wpisz pełną kwotę od 5 000 do 50 000 AMD.", currency:"AMD", added:"Dodano" }
};

export default function GiftCardsPage(){
  useEffect(() => { trackProductView("gift-card"); }, []);
  const {language}=useLanguage(), c=copy[language];
  const {addToCart,orderInfo}=useCart();
  const [format,setFormat]=useState<"DIGITAL"|"PHYSICAL">("DIGITAL"),[open,setOpen]=useState(false),[added,setAdded]=useState(false);
  const [value,setValue]=useState(10000);
  const price=value+(format==="PHYSICAL"?1000:0);
  function changeValue(amount:number){setValue(amount);setAdded(false);}
  const f={hy:{title:"Ընտրիր քարտի տարբերակը",digital:"Թվային նվեր քարտ",physical:"Տպագիր նվեր քարտ",digitalNote:"Հղումով և QR կոդով՝ հեշտ փոխանցելու համար։",physicalNote:"Տպագիր նվեր քարտ՝ նվիրելու համար։",balance:"Քարտի արժեքը",printing:"Տպագիր քարտ",total:"Վճարման ենթակա",note:"Քարտի տրամադրումը կճշտենք պատվերը հաստատելիս։"},en:{title:"Choose your card format",digital:"Digital gift card",physical:"Physical gift card",digitalNote:"A personal link and QR code, ready to share.",physicalNote:"A printed gift card, ready to give.",balance:"Gift card value",printing:"Printed card",total:"Total",note:"We’ll arrange delivery of your card when confirming your order."},ru:{title:"Выбери формат карты",digital:"Электронная карта",physical:"Физическая карта",digitalNote:"Ссылка и QR-код, которыми легко поделиться.",physicalNote:"Печатная подарочная карта для вручения.",balance:"Номинал карты",printing:"Печатная карта",total:"К оплате",note:"Получение карты уточним при подтверждении заказа."},pl:{title:"Wybierz format karty",digital:"Cyfrowa karta",physical:"Fizyczna karta",digitalNote:"Karta z linkiem i kodem QR, bez wydruku.",physicalNote:"Drukowana karta gotowa do wręczenia.",balance:"Wartość karty",printing:"Drukowana karta",total:"Do zapłaty",note:"Odbiór karty ustalimy przy potwierdzeniu zamówienia."}}[language];
  const money=(n:number)=>new Intl.NumberFormat(language==="hy"?"hy-AM":language).format(n);
  function add(){addToCart({id:`gift-card-${value}-${format.toLowerCase()}`,name:`${format==="DIGITAL"?f.digital:f.physical} · ${money(value)} ${c.currency}`,image:"/gift-card.svg",price,quantity:1,options:{productKind:"GIFT_CARD",amount:value,format,printingFee:format==="PHYSICAL"?1000:0,recipient:"",giftMessage:""}});setAdded(true);setOpen(true);}
  return (
    <main className="relative overflow-clip bg-[#69429a] px-4 py-8 text-[#603b89] sm:px-6 md:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-52 h-[580px] w-[580px] rounded-full bg-[#9460bc] opacity-30 blur-3xl" />
        <div className="absolute -bottom-64 -right-48 h-[640px] w-[640px] rounded-full border-[70px] border-[#8053ac] opacity-40" />
        <PawPrint className="absolute left-[5%] top-[65%] h-14 w-14 -rotate-12 text-[#ffe500] opacity-15" strokeWidth={1.3}/>
        <Sparkles className="absolute right-[6%] top-12 h-12 w-12 text-[#ffe500] opacity-25" strokeWidth={1.3}/>
      </div>
      <div className="relative mx-auto max-w-6xl">
        <div className="mb-8 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#ffe84a]">
          <Gift size={17} strokeWidth={1.8} /> CHUPABOO · {c.card}
        </div>
        <div className="grid items-start gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <section className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <h1 className={`text-[#ffe500] text-4xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl lg:text-6xl ${language === "hy" ? "w-full max-w-xl" : "max-w-xl"}`}>
              {language === "hy" ? <><span className="sr-only">{c.title}</span><span aria-hidden="true" className="block aspect-[3/1] w-full bg-[#ffe500]" style={{ maskImage: "url(/gift-card-heading-hy-uppercase.png)", WebkitMaskImage: "url(/gift-card-heading-hy-uppercase.png)", maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat", maskPosition: "center", WebkitMaskPosition: "center" }} /></> : <>{c.title}<span className="ml-2 inline-block text-[#b8cf45]">♡</span></>}
            </h1>
            <div className="relative mt-5 rounded-[2rem] border border-[#fff2c5] bg-[radial-gradient(ellipse_at_50%_35%,#fffdf3_0%,#fff4ce_65%,#f8e9b9_100%)] shadow-[0_24px_60px_-24px_rgba(35,12,62,0.45)] px-5 pb-5 pt-10 sm:px-8 sm:pt-14">
              <span aria-hidden="true" className="absolute right-6 top-5 text-[#9a78b3]"><Sparkles size={24} strokeWidth={1.3} /></span>
              <div className="relative mx-auto max-w-lg drop-shadow-[0_20px_18px_rgba(78,36,112,0.15)]">
                <GiftCardPreview recipient="" amount={`${money(value)} ${c.currency}`} language={language}/>
              </div>
              <div className="mt-7 flex items-center justify-center gap-2 border-t border-[#e5d6ae] pt-4 text-sm font-semibold text-[#8d6ca3]">
                <PawPrint size={17} strokeWidth={1.7}/><span>CHUPABOO pet bakery</span>
              </div>
            </div>
          </section>
          <form onSubmit={e=>{e.preventDefault();add();}} className="min-w-0 rounded-[2rem] border border-[#ebe2ee] bg-white p-5 shadow-[0_16px_60px_-30px_rgba(78,36,112,0.2)] sm:p-8">
            <fieldset className="mb-7 rounded-2xl bg-[#f7f2fb] p-4 sm:p-5">
              <legend className="sr-only">{c.amount}</legend>
              <label htmlFor="gift-card-amount" className="block text-sm font-bold">{c.amount}</label>
              <output htmlFor="gift-card-amount" className="mt-2 block text-3xl font-extrabold text-[#69429a]">{money(value)} <span className="text-sm">{c.currency}</span></output>
              <input id="gift-card-amount" type="range" min={5000} max={50000} step={1000} value={value} onChange={e=>changeValue(Number(e.target.value))} aria-valuetext={`${money(value)} ${c.currency}`} className="my-4 block h-6 w-full cursor-pointer accent-[#69429a]" />
              <div className="flex justify-between text-xs font-semibold text-[#8b7b94]"><span>{money(5000)}</span><span>{money(50000)} {c.currency}</span></div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[5000,10000,15000,20000,30000,50000].map(amount=><button key={amount} type="button" aria-pressed={value===amount} onClick={()=>changeValue(amount)} className={`min-h-10 rounded-xl border px-2 text-sm font-bold transition ${value===amount?"border-[#69429a] bg-[#69429a] text-white":"border-[#e6dcee] bg-white text-[#69429a] hover:border-[#69429a]"}`}>{money(amount)}</button>)}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-5 text-xl font-extrabold sm:text-2xl">{f.title}</legend>
              <div className="grid gap-3">
                {(["DIGITAL","PHYSICAL"] as const).map(kind=>{
                  const selected=format===kind;
                  const Icon=kind==="DIGITAL"?QrCode:Mail;
                  return <button key={kind} type="button" aria-pressed={selected} onClick={()=>{setFormat(kind);trackProductView("gift-card",kind);setAdded(false);}} className={`group relative flex min-w-0 items-start gap-3 rounded-[1.25rem] border-2 p-4 text-left transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#69429a] ${selected?"border-[#69429a] bg-[#fffbe5]":"border-[#eee8f2] bg-white hover:border-[#cdb9dc] hover:bg-[#fcfafc]"}`}>
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${selected?"bg-[#69429a] text-white":"bg-[#f1ebf6] text-[#8b6aa4]"}`}><Icon size={23} strokeWidth={1.6}/></span>
                    <span className="min-w-0 flex-1">
                      <strong className="block pr-5 text-base leading-6">{kind==="DIGITAL"?f.digital:f.physical}</strong>
                      <span className="mt-1 block text-sm leading-5 text-[#8b7b94]">{kind==="DIGITAL"?f.digitalNote:f.physicalNote}</span>
                      <strong className="mt-3 block text-lg">{money(value+(kind==="PHYSICAL"?1000:0))} <span className="text-xs font-semibold">{c.currency}</span></strong>
                    </span>
                    <span className={`absolute right-4 top-4 flex h-5 w-5 items-center justify-center rounded-full border ${selected?"border-[#69429a] bg-[#69429a] text-white":"border-[#dacee3]"}`}>{selected&&<Check size={13} strokeWidth={3}/>}</span>
                  </button>;
                })}
              </div>
            </fieldset>
            <div className="mb-5 mt-6 space-y-3 text-sm">
              <div className="flex justify-between gap-3 text-[#8b7b94]"><span>{f.balance}</span><strong className="text-[#603b89]">{money(value)} {c.currency}</strong></div>
              {format==="PHYSICAL"&&<div className="flex justify-between gap-3 text-[#8b7b94]"><span>{f.printing}</span><span>+{money(1000)} {c.currency}</span></div>}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eee8f2] pt-4"><span className="font-semibold">{f.total}</span><strong aria-live="polite" className="text-3xl font-extrabold tracking-tight">{money(price)} <span className="text-sm font-semibold">{c.currency}</span></strong></div>
            </div>
            <button className="flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#69429a] px-4 py-4 font-bold text-white shadow-[0_7px_18px_-8px_#69429a] transition hover:bg-[#7950a6] active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#69429a]">{added?<Check size={20}/>:<ShoppingBag size={20} strokeWidth={1.7}/>}<span>{added?c.added:c.add}</span><ArrowUpRight size={18} className="ml-auto shrink-0"/></button>
            <p className="mx-auto mt-4 max-w-xs text-center text-xs leading-5 text-[#9b8ba4]">{f.note}</p>
          </form>
        </div>
      </div>
      <CartDrawer isOpen={open} onClose={()=>setOpen(false)} orderInfo={orderInfo}/>
    </main>
  );
}
