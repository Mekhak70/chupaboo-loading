"use client";
import {useEffect,useRef,useState} from 'react';
import type {CartItem} from '@/components/cart-context';
import {promoT} from '@/lib/promo-codes/text';
export type PromoPayment={code:string;percent:number;scope:string;discount:number;total:number;items:{price:number}[];fingerprint:string};
export function PromoCodeRedeem({cart,language,onChange,value:applied}:{cart:CartItem[];language:string;value:PromoPayment|null;onChange:(value:PromoPayment|null)=>void}){
 const t=promoT(language),[code,setCode]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const fingerprint=JSON.stringify(cart),latest=useRef(fingerprint);
 useEffect(()=>{latest.current=fingerprint;},[fingerprint]);
 async function apply(){const original=fingerprint;setBusy(true);setError('');try{
  const r=await fetch('/api/promo-codes/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,items:cart})});const data=await r.json();if(!r.ok)throw Error(data.error);
  if(latest.current!==original)return;const value={...data,fingerprint:original};onChange(value);
 }catch(e){setError(t(e instanceof Error?e.message:'error'));}finally{setBusy(false);}}
 return <section className="space-y-2 rounded-2xl border border-purple-100 bg-white p-4"><h3 className="font-bold text-[#69429a]">{t('title')}</h3>{applied?.fingerprint===fingerprint?<div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span>{applied.code} · −{applied.percent}% · −{applied.discount.toLocaleString()} AMD</span><button type="button" className="text-[#69429a] underline" onClick={()=>{onChange(null);}}>{t('remove')}</button></div>:<div className="flex gap-2"><input aria-label={t('title')} value={code} onChange={e=>setCode(e.target.value.toUpperCase())} maxLength={40} autoComplete="off" className="min-w-0 flex-1 rounded-xl border border-purple-200 p-3"/><button type="button" disabled={busy||code.trim().length<3} onClick={()=>void apply()} className="shrink-0 rounded-xl bg-[#69429a] px-4 text-white disabled:opacity-40">{busy?'…':t('apply')}</button></div>}<p className="text-xs text-gray-500">{t('hint')}</p>{error&&<p role="alert" className="text-sm text-red-600">{error}</p>}</section>;
}
