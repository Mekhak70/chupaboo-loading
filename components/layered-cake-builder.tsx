"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronUp, ChevronDown, Trash2, Plus, PawPrint, Camera, Type, Bone, HelpCircle, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useCart } from "@/components/cart-context";
import { CartDrawer } from "@/components/CartDrawer";
import { getCatalogCake, type CatalogCake } from "@/lib/catalog-cakes";
import { INGREDIENT_ITEMS } from "@/lib/ingredient-pricing";
import { commonCreamSelections, toggleLayerIngredient, emptyDecoration, decorationIsPriced, decorationPrice, type CakeDecoration, defaultLayerSelection, layerExtras, layeredSnapshot, LAYER_FRUIT, LAYER_MEAT, LAYER_VEGETABLES, type LayerSelection } from "@/lib/layered-cake";
import { CakeBuilderSpotlight } from "@/components/cake-builder-spotlight";
import { LayeredCakePreview } from "@/components/layered-cake-preview";
import { useLayeredText } from "@/components/use-layered-text";
const money = (amount: number) => new Intl.NumberFormat("hy-AM", { style: "currency", currency: "AMD", maximumFractionDigits: 0 }).format(amount);

export function LayeredCakeBuilder({ product, locale }: { product: CatalogCake; locale: string }) {
  const config = product.layeredCake!;
  const { t } = useLanguage(); const lt = useLayeredText(); const { addToCart, orderInfo } = useCart();
  const [layers, setLayers] = useState<LayerSelection[]>(() => config.layers.length ? [{ ...defaultLayerSelection(config.layers[0].id), creamType: "" }] : []);
  const [active, setActive] = useState<number | null>(config.layers.length ? 0 : null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false); const [cartOpen, setCartOpen] = useState(false);
  const [error, setError] = useState(""); const lock = useRef(false);
  const [decoration, setDecoration] = useState<CakeDecoration>(() => ({ ...emptyDecoration(), creamType: "DAIRY", fillBetween: false, nameText: false, petName: "" }));
  const [guideStep, setGuideStep] = useState<number | null>(0);
  const guideSections = useRef<Record<number, HTMLElement | null>>({});
  // A fresh page visit always starts the guide; closing it only affects this visit.
  useEffect(() => {
    if (guideStep === null) return;
    guideSections.current[guideStep]?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [guideStep]);
  function finishGuide() { setGuideStep(null); }
  const guided = (step: number) => guideStep === step ? " cake-step-glow" : "";
  function guideTip(step: number) {
    if (guideStep !== step) return null;
    const titles = ["guideAdd", "guideRecipe", "guideCream", "guideDesign", "guideCart"] as const;
    return <div role="status" className="mb-3 flex items-center gap-2 rounded-2xl bg-[#f3f9de] px-3 py-2 text-xs font-semibold text-[#69429a]">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#69429a] text-white">{step + 1}</span><span className="flex-1">{lt(titles[step])}</span>
      <button type="button" onClick={finishGuide} aria-label={lt("guideSkip")} className="rounded-lg p-1"><X size={14} /></button>
    </div>;
  }
  const recipes = commonCreamSelections(layers, decoration);
  const selection = active === null ? null : recipes[active];
  const selectedLayers = recipes.map(piece => config.layers.find(part => part.id === piece.layerId)!);
  const ingredientLabel = (key: string) => { const item = INGREDIENT_ITEMS.find(item => item[0] === key); return item ? t(item[2]) : key; };
  const extras = recipes.reduce((sum, piece) => sum + Math.round(layerExtras(config, piece) * 100), 0) / 100;
  const designReady = decorationIsPriced(config, decoration);
  const designTotal = designReady ? decorationPrice(config, layers.length, decoration) : 0;
  const total = Math.round((extras + designTotal) * 100) / 100;
  const nameReady = !decoration.nameText || !!decoration.petName?.trim();
  const ready = layers.length >= config.minLayers && !!config.ingredientPrices && designReady && nameReady;
  const full = config.maxLayers !== null && layers.length >= config.maxLayers;
  const button = (selected: boolean) => `rounded-2xl border-2 px-3 py-2.5 text-sm font-semibold transition-colors ${selected ? "border-[#aed137] bg-[#f3f9de] text-[#69429a]" : "border-[#eee6f5] bg-white text-[#69429a] hover:border-[#c8b2dd]"}`;
  const displayPrice = (value: number | undefined) => value === undefined ? lt("pricePending") : money(value);
  function addLayer() {
    if (full || !config.layers.length) return;
    setLayers(old => [...old, { ...defaultLayerSelection(config.layers[0].id), creamType: "" }]);
    setActive(layers.length); setError("");
    if (guideStep === 0) setGuideStep(1);
  }
  function patch(values: Partial<LayerSelection>) { setLayers(old => old.map((item, index) => index === active ? { ...item, ...values } : item)); setError(""); }
  function move(index: number, step: number) {
    const destination = index + step; if (destination < 0 || destination >= layers.length) return;
    setLayers(old => { const next = [...old]; [next[index], next[destination]] = [next[destination], next[index]]; return next; }); setActive(destination);
  }
  async function add() {
    if (lock.current || !ready) return;
    lock.current = true; setAdding(true); setError("");
    try {
      const latest = await getCatalogCake(product.id);
      if (!latest || latest.productKind !== "LAYERED_CAKE" || JSON.stringify(latest.layeredCake) !== JSON.stringify(config)) { setError(lt("changed")); return; }
      const snapshot = layeredSnapshot(config, layers, "", decoration);
      addToCart({ id: product.id, name: product.name, image: product.image, price: snapshot.price, quantity, options: { ...snapshot.options, cakeSize: product.category } });
      setCartOpen(true);
      if (guideStep !== null) finishGuide();
    } catch { setError(lt("error")); } finally { lock.current = false; setAdding(false); }
  }
  const preview = <LayeredCakePreview layers={selectedLayers} decoration={decoration} recipes={recipes} />;
  return <main className="min-h-screen bg-[#faf8fc] pb-8">
    <Link href={`/${locale}/cakes`} className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 text-sm font-semibold text-[#69429a]"><ArrowLeft size={17} />{t("ourCakesLabel")}</Link>
    <div className="layered-mobile-preview md:hidden">{preview}</div>
    <div className="layered-builder-content mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-[.9fr_1.1fr]">
      <div className="hidden self-start md:sticky md:top-24 md:block">{preview}</div>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3"><h1 className="text-2xl font-extrabold text-[#69429a]">{product.name}</h1><button type="button" aria-label={lt("guideHelp")} title={lt("guideHelp")} onClick={() => setGuideStep(layers.length ? 1 : 0)} className="rounded-full border border-purple-100 bg-white p-2 text-[#69429a]"><HelpCircle size={19} /></button></div>
        <fieldset disabled={adding} className="space-y-4 disabled:opacity-60">
          <section data-cake-guide-step="0" ref={node => { guideSections.current[0] = node; }} className={`cake-guide-section rounded-3xl border border-[#eee6f5] bg-white p-4${guided(0)}`}>
            {guideTip(0)}
            <div className="flex items-center justify-between gap-3"><h2 className="font-bold text-[#69429a]">{lt("layers")}</h2><button type="button" disabled={full} onClick={addLayer} className="rounded-2xl bg-[#69429a] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"><Plus size={16} className="mr-1 inline" />{lt("add")}</button></div>
            <ol className="mt-3 flex max-h-48 flex-col gap-2 overflow-y-auto">{recipes.map((item, index) => <li key={index} className={`flex items-center gap-1 rounded-2xl border-2 p-2 ${active === index ? "border-[#aed137] bg-[#f7fbe9]" : "border-[#f1eaf7]"}`}>
              <button type="button" aria-pressed={active === index} onClick={() => setActive(index)} className="flex min-w-0 flex-1 items-center gap-3 text-left text-sm text-[#69429a]"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eee5f7] font-bold">{index + 1}</span><span className="min-w-0"><strong>{config.ingredientPrices ? money(layerExtras(config, item)) : lt("layer", { n: index + 1 })}</strong><span className="block truncate text-xs text-gray-500">{[...(item.cakeType === "MEAT" ? [ingredientLabel(item.selectedAnimal)] : []), ...item.selectedVegetables.map(ingredientLabel)].join(" · ")}</span></span></button>
              <button type="button" disabled={index === layers.length - 1} aria-label={lt("up")} onClick={() => move(index, 1)} className="rounded-xl p-2 text-[#69429a] disabled:opacity-20"><ChevronUp size={16} /></button>
              <button type="button" disabled={index === 0} aria-label={lt("down")} onClick={() => move(index, -1)} className="rounded-xl p-2 text-[#69429a] disabled:opacity-20"><ChevronDown size={16} /></button>
              <button type="button" disabled={layers.length <= 1} aria-label={`${lt("remove")} · ${lt("layer", { n: index + 1 })}`} onClick={() => { setLayers(old => old.filter((_, i) => i !== index)); setActive(layers.length > 1 ? Math.min(index, layers.length - 2) : null); if (layers.length === 1 && guideStep !== null) setGuideStep(0); }} className="rounded-xl p-2 text-[#a88bbf] disabled:opacity-20"><Trash2 size={16} /></button>
            </li>)}</ol>
          </section>
          {selection && <section data-cake-guide-step="1" ref={node => { guideSections.current[1] = node; }} className={`cake-guide-section space-y-4 rounded-3xl border border-[#eee6f5] bg-white p-4${guided(1)}`}>{guideTip(1)}<h2 className="font-bold text-[#69429a]">{lt("layer", { n: active! + 1 })}</h2>
            <div className="flex flex-wrap gap-2">{(["MEAT", "VEGETABLES", "FRUIT"] as const).map(type => <button key={type} type="button" onClick={() => { if (selection.cakeType === type) return; patch({ cakeType: type, selectedAnimal: type === "MEAT" ? (selection.selectedAnimal || "CHICKEN") : "", selectedVegetables: type === "FRUIT" ? ["APPLE", "BANANA"] : ["POTATO", "CARROT"] }); }} aria-pressed={selection.cakeType === type} className={button(selection.cakeType === type)}>{t(type)}</button>)}</div>
            {selection.cakeType === "MEAT" && <div className="flex flex-wrap gap-2">{LAYER_MEAT.map(key => <button key={key} type="button" onClick={() => patch({ selectedAnimal: key })} aria-pressed={selection.selectedAnimal === key} className={button(selection.selectedAnimal === key)}>{ingredientLabel(key)}</button>)}</div>}
            <div><p className="mb-2 text-xs text-[#9984ac]">{lt("twoVegetables")}</p><div className="flex flex-wrap gap-2">{(selection.cakeType === "FRUIT" ? LAYER_FRUIT : LAYER_VEGETABLES).map(key => <button key={key} type="button" aria-pressed={selection.selectedVegetables.includes(key)} onClick={() => patch({ selectedVegetables: toggleLayerIngredient(selection.selectedVegetables, key) })} className={button(selection.selectedVegetables.includes(key))}>{ingredientLabel(key)}</button>)}</div></div>
          </section>}
          <section data-cake-guide-step="2" ref={node => { guideSections.current[2] = node; }} className={`cake-guide-section space-y-3 rounded-3xl border border-[#eee6f5] bg-white p-4${guided(2)}`}>{guideTip(2)}<h2 className="font-bold text-[#69429a]">{lt("cream")}</h2>
            <div className="flex flex-wrap gap-2">{["DAIRY", "PLANTBASEDMILK", "PLANTBASED"].map(key => <button key={key} type="button" aria-pressed={decoration.creamType === key} onClick={() => setDecoration(old => ({ ...old, creamType: key }))} className={button(decoration.creamType === key)}>{ingredientLabel(key)}</button>)}</div>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-[#faf7fd] p-3 text-sm text-[#69429a]"><input type="checkbox" checked={!!decoration.fillBetween} onChange={e => setDecoration(old => ({ ...old, fillBetween: e.target.checked }))} className="h-4 w-4 accent-[#69429a]" />{lt("between")}</label>
          </section>
          <section data-cake-guide-step="3" ref={node => { guideSections.current[3] = node; }} className={`cake-guide-section space-y-3 rounded-3xl border border-[#eee6f5] bg-white p-4${guided(3)}`}>{guideTip(3)}<h2 className="font-bold text-[#69429a]">{lt("decoration")}</h2>
            <div className="grid grid-cols-3 gap-2">{([['NONE', 'noCream'], ['TOP', 'topCream'], ['FULL', 'coated']] as const).map(([mode, label]) => <button type="button" key={mode} aria-pressed={decoration.coating === mode} onClick={() => setDecoration(old => ({ ...old, coating: mode }))} className={button(decoration.coating === mode)}>{lt(label)}</button>)}</div>
            <div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={!!decoration.nameText && !decoration.dogPortrait} onClick={() => setDecoration(old => ({ ...old, nameText: !(old.nameText && !old.dogPortrait), dogPortrait: false }))} className={button(!!decoration.nameText && !decoration.dogPortrait)}><Type size={19} className="mx-auto mb-1" />{lt("nameOnly")}<span className="block text-xs font-normal">{displayPrice(config.designPrices?.nameText)}</span></button><button type="button" aria-pressed={decoration.dogPortrait} onClick={() => setDecoration(old => ({ ...old, nameText: !old.dogPortrait, dogPortrait: !old.dogPortrait }))} className={button(decoration.dogPortrait)}><Camera size={19} className="mx-auto mb-1" />{lt("photoName")}<span className="block text-xs font-normal">{displayPrice(config.designPrices?.dogPortrait)}</span></button></div>
            {decoration.nameText && <input type="text" maxLength={40} aria-label={lt("petName")} placeholder={lt("petName")} value={decoration.petName ?? ""} onChange={e => setDecoration(old => ({ ...old, petName: e.target.value }))} className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm outline-none focus:border-[#aed137]" />}
            <div className="grid grid-cols-2 gap-2">{(['paws', 'bones'] as const).map(key => <button type="button" key={key} aria-pressed={!!decoration[key]} onClick={() => setDecoration(old => ({ ...old, paws: key === "paws" ? !old.paws : false, bones: key === "bones" ? !old.bones : false }))} className={button(!!decoration[key])}><span>{key === 'paws' ? <PawPrint size={18} className="mr-2 inline" /> : <Bone size={18} className="mr-2 inline" />}{lt(key === 'paws' ? 'paws' : 'sideBones')}</span><span className="block text-xs font-normal">{displayPrice(config.designPrices?.[key])}</span></button>)}</div>
            {decoration.dogPortrait && <p className="text-xs text-[#9984ac]">{lt("dogNote")}</p>}
          </section>
          <details className="rounded-3xl border border-[#eee6f5] bg-white p-4"><summary className="cursor-pointer text-sm font-semibold text-[#69429a]">{lt("moreDesign")}</summary><div className="mt-3 space-y-3"><textarea maxLength={2000} aria-label={lt("customDesign")} placeholder={lt("customDesign")} value={decoration.customRequest ?? ""} onChange={e => setDecoration(old => ({ ...old, customRequest: e.target.value }))} className="w-full rounded-2xl border border-purple-200 p-3 text-sm" /><a href={`https://wa.me/37433775750?text=${encodeURIComponent(`${product.name} · ${layers.length} ${lt("layers")}\n${decoration.customRequest ?? ""}`)}`} target="_blank" rel="noopener noreferrer" className="inline-block rounded-2xl bg-[#69429a] px-4 py-2 text-sm text-white">{lt("sendDesign")}</a><p className="text-xs text-[#9984ac]">{lt("quote")}</p></div></details>
        </fieldset>
        <div data-cake-guide-step="4" ref={node => { guideSections.current[4] = node; }} className={`cake-guide-section sticky bottom-3 z-30 space-y-3 rounded-3xl border border-[#e9def2] bg-white p-4 shadow-lg shadow-purple-100/60${guided(4)}`}>{guideTip(4)}
          <div className="flex items-center justify-between gap-3"><span className="text-sm font-bold text-[#69429a]">{lt("total")}</span><strong className="text-xl text-[#69429a]" aria-live="polite">{config.ingredientPrices && designReady ? money(total * Math.max(0, quantity)) : lt("pricePending")}</strong></div>
          <details className="text-xs text-[#9984ac]"><summary className="cursor-pointer">{lt("recipeTotal")} · {lt("decoration")}</summary><div className="mt-1 flex justify-between"><span>{money(extras)}</span><span>{designReady ? money(designTotal) : lt("pricePending")}</span></div></details>
          <div className="flex gap-2"><input type="number" aria-label={lt("quantity")} min="1" max="10000" step="1" value={quantity || ""} onChange={e => setQuantity(Number.isSafeInteger(e.target.valueAsNumber) ? e.target.valueAsNumber : 0)} className="w-16 rounded-2xl border border-purple-100 p-2 text-center text-[#69429a]" /><button type="button" disabled={adding || !ready || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10000} onClick={() => void add()} className="flex-1 rounded-2xl bg-[#69429a] px-4 py-3 text-sm font-bold text-white disabled:opacity-40">{adding ? t("loading") : !config.ingredientPrices || !designReady ? lt("pricePending") : !nameReady ? lt("petName") : layers.length < config.minLayers ? lt("minimum", { n: config.minLayers }) : lt("addCart")}</button></div>
          {decoration.customRequest?.trim() && <p className="text-xs text-[#9984ac]">{lt("quote")}</p>}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
    <CakeBuilderSpotlight step={guideStep} onClose={finishGuide} closeLabel={lt("guideSkip")} onAdvance={() => setGuideStep(previous => previous === null || previous >= 4 ? null : previous + 1)} />
    <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} orderInfo={orderInfo} />
    <style>{`.cake-guide-section{scroll-margin-top:112px}.cake-step-glow{box-shadow:0 0 0 3px #aed13766,0 0 22px #aed13730;animation:cake-guide-glow 2.6s ease-in-out infinite}.cake-guide-arrow{animation:cake-guide-bob 1.6s ease-in-out infinite}@keyframes cake-guide-glow{50%{box-shadow:0 0 0 5px #aed13733,0 0 28px #69429a18}}@keyframes cake-guide-bob{50%{transform:translateY(3px)}}@media(prefers-reduced-motion:reduce){.cake-step-glow,.cake-guide-arrow{animation:none}}.layered-preview-art{max-height:300px}.layered-mobile-preview{display:none}@media(max-width:767px){.cake-guide-section{scroll-margin-top:280px}.layered-mobile-preview{display:block;position:fixed;top:64px;left:12px;right:12px;z-index:35}.layered-mobile-preview .layered-preview{padding:8px 12px;border-radius:22px;box-shadow:0 8px 24px #69429a15}.layered-mobile-preview .layered-preview-art{height:138px;width:100%}.layered-builder-content{padding-top:194px}}`}</style>
  </main>;
}
