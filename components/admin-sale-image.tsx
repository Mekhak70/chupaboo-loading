"use client";
import { useState, useEffect } from "react";

export function AdminSaleImage({image,name}:{image?:string|null;name:string}) {
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>{if(!expanded)return;const close=(event:KeyboardEvent)=>{if(event.key==="Escape")setExpanded(false);};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close);},[expanded]);
  const [failed,setFailed]=useState<string|null>(null);
  const source=image&&(/^(https?:\/\/|\/(?!\/)|data:image\/)/i.test(image))?image:null;
  if(!source||source===failed)return <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-purple-50 p-2 text-center text-xs text-gray-400">Նկար չկա</span>;
  const photo=<img src={source} alt={name} loading="lazy" className="h-20 w-20 shrink-0 rounded-xl border border-purple-100 bg-white object-contain" onError={()=>setFailed(source)}/>;
  return /^https?:\/\/|^\/(?!\/)/i.test(source)?<a href={source} target="_blank" rel="noopener noreferrer" aria-label={`Բացել ${name} ապրանքի նկարը`} className="block w-fit shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#69429a]">{photo}</a>:<><button type="button" onClick={()=>setExpanded(true)} aria-label={`Բացել ${name} տորթի նախադիտումը`} className="block shrink-0 rounded-xl focus-visible:ring-2 focus-visible:ring-[#69429a]">{photo}</button>{expanded&&<div role="dialog" aria-modal="true" aria-label={`${name} · Տորթի նախադիտում`} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-5" onClick={()=>setExpanded(false)}><button type="button" autoFocus onClick={()=>setExpanded(false)} aria-label="Փակել նախադիտումը" className="absolute right-5 top-5 rounded-full bg-white px-4 py-2 text-xl">×</button><img src={source} alt={`${name} · Հավաքված տորթ`} className="max-h-[85vh] max-w-[90vw] rounded-2xl bg-white object-contain" onClick={event=>event.stopPropagation()}/></div>}</>;
}
