"use client";

import { useEffect, useState } from "react";
import { randomId } from "@/lib/random-id";
import { supabase } from "@/lib/supabase";

type Product = { id: string; name: string; price: number; image_path: string; ingredients: string; stock_quantity: number; is_active: boolean };
const marker = "holiday-box:";
const inputClass = "w-full rounded-xl border border-purple-200 bg-white px-4 py-3";
export function AdminHolidayBox({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("100");
  const [kind, setKind] = useState("tree");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function load() {
    const { data, error } = await supabase.from("catalog_products").select("id,name,price,image_path,ingredients,stock_quantity,is_active").eq("section", "available").like("ingredients", `${marker}%`).order("name");
    if (error) setMessage("Չհաջողվեց բեռնել ապրանքները։");
    else setProducts(data ?? []);
  }
  useEffect(() => {
    let active = true;
    void supabase.from("catalog_products").select("id,name,price,image_path,ingredients,stock_quantity,is_active").eq("section", "available").like("ingredients", `${marker}%`).order("name").then(({ data, error }) => {
      if (!active) return;
      if (error) setMessage("Չհաջողվեց բեռնել ապրանքները։");
      else setProducts(data ?? []);
    });
    return () => { active = false; };
  }, []);
  function reset() { setEditing(null); setName(""); setPrice(""); setStock("100"); setKind("tree"); setFile(null); }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !Number.isFinite(Number(price)) || Number(price) <= 0 || !Number.isInteger(Number(stock)) || Number(stock) < 0 || (!editing && !file)) { setMessage("Լրացրու անունը, գինը, քանակը և նկարը։"); return; }
    if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)) { setMessage("Ընտրիր JPG, PNG կամ WebP՝ մինչև 5 ՄԲ։"); return; }
    setBusy(true); onBusyChange(true); setMessage("");
    let uploaded = "";
    try {
      let path = editing?.image_path ?? "";
      if (file) {
        const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        uploaded = `catalog/${randomId()}.${extension}`;
        const { error } = await supabase.storage.from("catalog-images").upload(uploaded, file);
        if (error) throw error;
        path = uploaded;
      }
      const payload = { section: "available", name: name.trim(), price: Number(price), image_path: path, ingredients: `${marker}${kind}`, stock_quantity: Number(stock), is_active: editing?.is_active ?? true, product_kind: "CAKE", cake_size: null, has_cream: false, design_types: ["STANDARD"], standard_text: "" };
      const result = editing ? await supabase.from("catalog_products").update(payload).eq("id", editing.id).select("id").single() : await supabase.from("catalog_products").insert({ ...payload, id: randomId() }).select("id").single();
      if (result.error) throw result.error;
      uploaded = ""; reset(); await load(); setMessage("Պահպանված է։");
    } catch (error) {
      if (uploaded) await supabase.storage.from("catalog-images").remove([uploaded]).catch(() => {});
      const detail = error && typeof error === "object" && "message" in error ? String(error.message) : "";
      setMessage(`Չհաջողվեց պահպանել։ ${detail || "Կրկին փորձիր։"}`);
    }
    finally { setBusy(false); onBusyChange(false); }
  }
  return <section className="rounded-3xl bg-white p-5 text-[#69429a] md:p-8"><h2 className="mb-5 text-2xl font-bold">Ամանորյա բոքս</h2><p className="mb-5 text-sm text-gray-500">Բլինչիկի և տոլմայի գինը նշիր 3 հատանոց հավաքածուի համար։ Քանակը՝ հավաքածուների քանակն է։</p><form onSubmit={save}><fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2"><label>Անուն<input required value={name} onChange={e => setName(e.target.value)} className={inputClass}/></label><label>Գին · դրամ<input required type="number" min="1" step="1" value={price} onChange={e => setPrice(e.target.value)} className={inputClass}/></label><label>Տեսակ<select value={kind} onChange={e => setKind(e.target.value)} className={inputClass}><option value="tree">Տոնածառ</option><option value="blinchiks">3 հատ բլինչիկ</option><option value="skewer">Շամփուրիկ</option><option value="dolma">3 հատ տոլմա</option><option value="ham">Փոքր խոզի բուդ</option></select></label><label>Առկա քանակ<input required type="number" min="0" step="1" value={stock} onChange={e => setStock(e.target.value)} className={inputClass}/></label><label className="sm:col-span-2">Նկար · թափանցիկ ֆոնով PNG-ն նույնպես ընդունվում է<input key={editing?.id ?? products.length} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFile(e.target.files?.[0] ?? null)} className={inputClass}/></label><button className="rounded-xl bg-[#69429a] px-5 py-3 font-bold text-white">{busy ? "Պահպանվում է…" : editing ? "Պահպանել փոփոխությունները" : "Ավելացնել ապրանք"}</button>{editing && <button type="button" onClick={reset}>Չեղարկել</button>}</fieldset></form>{message && <p role="status" className="my-4">{message}</p>}<div className="mt-6 grid gap-3 sm:grid-cols-2">{products.map(p => <article key={p.id} className="flex items-center gap-4 rounded-2xl border border-purple-100 p-3"><img src={/^https?:\/\//.test(p.image_path) ? p.image_path : supabase.storage.from("catalog-images").getPublicUrl(p.image_path).data.publicUrl} alt={p.name} className="h-20 w-20 rounded-xl object-contain"/><div className="min-w-0 flex-1"><h3 className="break-words font-bold">{p.name}</h3><p>{p.price.toLocaleString()} ֏ · {p.stock_quantity} հատ</p><button disabled={busy} type="button" className="mt-2 underline" onClick={() => { setEditing(p); setName(p.name); setPrice(String(p.price)); setStock(String(p.stock_quantity)); setKind(p.ingredients.slice(marker.length)); setFile(null); setMessage(""); }}>Խմբագրել</button></div></article>)}</div></section>;
}
