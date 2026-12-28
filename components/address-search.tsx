"use client";
import { useEffect, useId, useState } from "react";
import { MapPin } from "lucide-react";

export type AddressOption = { label:string; lat:number; lon:number; settlement?:string };

export function AddressSearch({value,placeholder,label,onChange}:{
  value:string; placeholder:string; label:string;
  onChange:(text:string, option:AddressOption|null)=>void;
}) {
  const id = useId();
  const [open,setOpen] = useState(false);
  const [index,setIndex] = useState(-1);
  const [result,setResult] = useState<{query:string;items:AddressOption[]}|null>(null);
  const query = value.trim().split(/[,\s]+(?:բն\.?|բնակարան|մուտք|հարկ|apt\.?|кв\.?)\s*\d/iu)[0];
  const items = open && result?.query === query ? result.items : [];
  useEffect(()=>{
    if (!open || query.length < 3 || query.endsWith(",")) return;
    const controller = new AbortController();
    const timer = setTimeout(async ()=>{
      try {
        const response = await fetch("/api/address-suggestions?q="+encodeURIComponent(query),{signal:controller.signal});
        const data = await response.json();
        if (!controller.signal.aborted && Array.isArray(data)) setResult({query,items:data});
      } catch { /* Manual entry remains available. */ }
    },350);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[open,query]);

  function choose(option:AddressOption) {
    if (option.settlement) {
      setIndex(-1);
      setOpen(true);
      onChange(option.settlement + ", ", null);
      return;
    }
    setOpen(false);
    const number = query.match(/\s(\d+[\d/]*)$/)?.[1];
    const missing = number && !/\d$/.test(option.label) ? " "+number : "";
    onChange(option.label+missing+value.trim().slice(query.length), missing ? null : option);
  }

  return <div>
    <input role="combobox" aria-label={label} aria-autocomplete="list" autoComplete="off"
      aria-expanded={!!items.length} aria-controls={id}
      aria-activedescendant={items[index] ? id+"-"+index : undefined}
      value={value} placeholder={placeholder} required
      className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#69429a] border-gray-300"
      onFocus={()=>{setOpen(true);setIndex(-1);}} onBlur={()=>setOpen(false)}
      onChange={e=>{setOpen(true);setIndex(-1);onChange(e.target.value,null);}}
      onKeyDown={e=>{
        if(e.key==="Escape") {setOpen(false);return;}
        if(!items.length) return;
        if(e.key==="ArrowDown" || e.key==="ArrowUp"){
          e.preventDefault();
          setIndex(i=>e.key==="ArrowDown" ? (i+1)%items.length : i<=0 ? items.length-1 : i-1);
        }
        if(e.key==="Enter" && items[index]){e.preventDefault();choose(items[index]);}
      }} />
    {!!items.length && <>
      <ul id={id} role="listbox" className="mt-1 overflow-hidden rounded-xl border border-purple-100 bg-white shadow-md divide-y divide-gray-100">
        {items.map((item,i)=><li key={item.label} id={id+"-"+i} role="option" aria-selected={i===index}
          onPointerDown={e=>e.preventDefault()} onClick={()=>choose(item)}
          className={`flex cursor-pointer items-center gap-2 px-3 py-3 text-sm text-gray-800 hover:bg-purple-50 ${index===i?"bg-purple-50":""}`}>
          <MapPin className="h-4 w-4 shrink-0 text-purple-700"/>{item.label}
        </li>)}
      </ul>
      <a className="text-[10px] text-gray-500" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap · Photon</a>
    </>}
  </div>;
}
