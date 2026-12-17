"use client";
import { captureCakePreview } from "@/lib/cake-preview-image";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronUp, ChevronDown, Trash2, Plus, PawPrint, Camera, Type, TreePine, HelpCircle, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useCart } from "@/components/cart-context";
import { CartDrawer } from "@/components/CartDrawer";
import { getCatalogCake, type CatalogCake } from "@/lib/catalog-cakes";
import { INGREDIENT_ITEMS } from "@/lib/ingredient-pricing";
import { DAIRY_COLORS, PATTERN_COLORS, CAKE_PATTERNS, layeredDesignPrices, commonCreamSelections, toggleLayerIngredient, emptyDecoration, decorationIsPriced, decorationPrice, type CakeDecoration, defaultLayerSelection, layerExtras, layeredSnapshot, LAYER_FRUIT, LAYER_MEAT, LAYER_VEGETABLES, type LayerSelection } from "@/lib/layered-cake";
import { CakeBuilderSpotlight } from "@/components/cake-builder-spotlight";
import { CakePatternMotif } from "@/components/cake-pattern-motif";
import { LayeredCakePreview } from "@/components/layered-cake-preview";
import { useLayeredText } from "@/components/use-layered-text";
const money = (amount: number) => new Intl.NumberFormat("hy-AM", { style: "currency", currency: "AMD", maximumFractionDigits: 0 }).format(amount);

export function LayeredCakeBuilder({ product, locale }: { product: CatalogCake; locale: string }) {
  const config = product.layeredCake!;
  const { t } = useLanguage(); const lt = useLayeredText(); const { addToCart, orderInfo } = useCart();
  const [layers, setLayers] = useState<LayerSelection[]>(() => config.layers.length ? Array.from({length:config.minLayers},()=>({ ...defaultLayerSelection(config.layers[0].id), creamType: "" })) : []);
  const [sharedRecipe, setSharedRecipe] = useState(false);
  const [active, setActive] = useState<number | null>(config.layers.length ? 0 : null);
  const [examplesOpen,setExamplesOpen]=useState(false);
  useEffect(()=>{if(!examplesOpen)return;const close=(event:KeyboardEvent)=>{if(event.key==="Escape")setExamplesOpen(false);};const previous=document.body.style.overflow;document.body.style.overflow="hidden";document.addEventListener("keydown",close);return()=>{document.body.style.overflow=previous;document.removeEventListener("keydown",close);};},[examplesOpen]);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false); const [cartOpen, setCartOpen] = useState(false);
  const [error, setError] = useState(""); const lock = useRef(false);
  const [decoration, setDecoration] = useState<CakeDecoration>(() => ({ ...emptyDecoration(), size: "STANDARD", creamType: "DAIRY", fillBetween: false, nameText: false, petName: "" }));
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
      <button type="button" onClick={() => setGuideStep(step >= 4 ? null : step + 1)} className="shrink-0 rounded-lg bg-[#69429a] px-2 py-2 text-white md:hidden">{lt(step >= 4 ? "guideFinish" : "guideNext")}</button>
      <button type="button" onClick={finishGuide} aria-label={lt("guideSkip")} className="rounded-lg p-1"><X size={14} /></button>
    </div>;
  }
  const recipes = commonCreamSelections(layers, decoration);
  const selection = active === null ? null : recipes[active];
  const selectedLayers = recipes.map(piece => config.layers.find(part => part.id === piece.layerId)!);
  const ingredientLabel = (key: string) => { const item = INGREDIENT_ITEMS.find(item => item[0] === key); return item ? t(item[2]) : key; };
  const extras = recipes.reduce((sum, piece, index) => sum + Math.round(layerExtras(config, piece, decoration.size,index) * 100), 0) / 100;
  const designPrices = layeredDesignPrices(config, decoration);
  const designReady = decorationIsPriced(config, decoration);
  const designTotal = designReady ? decorationPrice(config, layers.length, decoration) : 0;
  const total = Math.round((extras + designTotal) * 100) / 100;
  const nameReady = !decoration.nameText || !!decoration.petName?.trim();
  const ready = layers.length >= config.minLayers && !!(config.ingredientPrices || config.catalogPricing) && designReady && nameReady;
  const full = config.maxLayers !== null && layers.length >= config.maxLayers;
  const button = (selected: boolean) => `rounded-2xl border-2 px-3 py-2.5 text-sm font-semibold transition-colors ${selected ? "border-[#aed137] bg-[#f3f9de] text-[#69429a]" : "border-[#eee6f5] bg-white text-[#69429a] hover:border-[#c8b2dd]"}`;
  const displayPrice = (value: number | undefined) => value === undefined ? lt("pricePending") : money(value);
  const groupStarts = recipes.flatMap((_, index) => index % 2 === 0 ? [index] : []);
  const groupLabel = (start: number) => lt("layer", {
    n: start + 1 < layers.length ? `${start + 1}–${start + 2}` : start + 1,
  });
  function addLayer() {
    if (full || !config.layers.length) return;
    const nextGroup = layers.length - layers.length % 2;
    setLayers(old => [...old, old.length > 0 && (sharedRecipe || old.length % 2 === 1) ? old[old.length - 1] :
      { ...defaultLayerSelection(config.layers[0].id), creamType: "" }]);
    setActive(nextGroup);
    setError("");
    if (guideStep === 0) setGuideStep(1);
  }
  function patch(values: Partial<LayerSelection>) {
    setLayers(old => old.map((item, index) => (sharedRecipe || index - index % 2 === active) ? { ...item, ...values } : item));
    setError("");
  }
  function move(start: number, step: number) {
    const destination = start + step * 2;
    if (destination < 0 || destination >= layers.length) return;
    setLayers(old => old.map((item, index) => {
      const group = index - index % 2;
      if (group === start) return old[destination];
      if (group === destination) return old[start];
      return item;
    }));
    setActive(destination);
  }
  function removeLayer(start: number) {
    if (layers.length <= config.minLayers) return;
    const position = Math.min(start + 1, layers.length - 1);
    setLayers(old => {
      const next = old.filter((_, index) => index !== position);
      return next.map((_, index) => next[index - index % 2]);
    });
    setActive(Math.min(start, Math.floor((layers.length - 2) / 2) * 2));
    setError("");
  }
  async function add() {
    if (lock.current || !ready) return;
    lock.current = true; setAdding(true); setError("");
    try {
      const latest = await getCatalogCake(product.id);
      if (!latest || latest.productKind !== "LAYERED_CAKE" || JSON.stringify(latest.layeredCake) !== JSON.stringify(config)) { setError(lt("changed")); return; }
      const snapshot = layeredSnapshot(config, layers, "", decoration);
      const art=typeof document!=="undefined"?Array.from(document.querySelectorAll<HTMLElement>(".layered-preview-art")).find(node=>node.getBoundingClientRect().width>0):undefined;
      const previewImage=art?await captureCakePreview(art):undefined;
      addToCart({ id: product.id, name: product.name, image: product.image, price: snapshot.price, quantity, options: { ...snapshot.options,previewImage } });
      setCartOpen(true);
      if (guideStep !== null) finishGuide();
    } catch { setError(lt("error")); } finally { lock.current = false; setAdding(false); }
  }
  const [scrollingDown, setScrollingDown] = useState(false);
  useEffect(() => {
    let previousY = Math.max(0, window.scrollY);
    const handleScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - previousY;
      if (currentY > 0 && Math.abs(delta) < 8 &&
          currentY + window.innerHeight < document.documentElement.scrollHeight - 8) return;
      previousY = currentY;
      const atEnd = currentY + window.innerHeight >= document.documentElement.scrollHeight - 8;
      setScrollingDown(currentY > 0 && delta > 0 && !atEnd);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);
  const preview = <LayeredCakePreview layers={selectedLayers} decoration={decoration} recipes={recipes} noteHidden={scrollingDown} />;
  return <main className="min-h-screen bg-[#faf8fc] pb-8">
    <Link href={`/${locale}/cakes`} className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-4 text-sm font-semibold text-[#69429a]"><ArrowLeft size={17} />{t("ourCakesLabel")}</Link>
    <div className="layered-builder-content mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-[.9fr_1.1fr]" style={{ "--mobile-cake-height": Math.min(250, 150 + selectedLayers.length * 12 + (decoration.dogTopper ? 28 : 0)) + "px" } as React.CSSProperties}>
      <div data-guide-active={guideStep !== null} className="layered-builder-preview self-start md:sticky md:top-24">{preview}</div>
      <div className="space-y-4">
        <div className="flex gap-2" role="group" aria-label={lt("size")}>
          {(["MIDI","STANDARD"] as const).map(size=><button key={size} type="button" aria-pressed={decoration.size===size} className={button(decoration.size===size)} onClick={()=>setDecoration(old=>({...old,size}))}>{size==="MIDI"?lt("medium"):lt("standard")}</button>)}
        </div>
        <button type="button" onClick={()=>setExamplesOpen(true)} className="rounded-2xl border border-[#ddd0eb] bg-white px-4 py-2.5 text-sm font-semibold text-[#69429a]">{lt("examples")}</button>
        <div className="flex items-center justify-between gap-3"><h1 className="text-2xl font-extrabold text-[#69429a]">{product.name}</h1><button type="button" aria-label={lt("guideHelp")} title={lt("guideHelp")} onClick={() => setGuideStep(layers.length ? 1 : 0)} className="rounded-full border border-purple-100 bg-white p-2 text-[#69429a]"><HelpCircle size={19} /></button></div>
        <fieldset disabled={adding} className="space-y-4 disabled:opacity-60">
          <section data-cake-guide-step="0" ref={node => { guideSections.current[0] = node; }} className={`cake-guide-section rounded-3xl border border-[#eee6f5] bg-white p-4${guided(0)}`}>
            {guideTip(0)}
            <div className="flex items-center justify-between gap-3"><h2 className="font-bold text-[#69429a]">{lt("layers")}</h2><button type="button" disabled={full} onClick={addLayer} className="rounded-2xl bg-[#69429a] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40"><Plus size={16} className="mr-1 inline" />{lt("add")}</button></div>
            <ol className="mt-3 flex max-h-48 flex-col gap-2 overflow-y-auto">{groupStarts.map(index => { const item = recipes[index]; const groupTotal = recipes.slice(index, index + 2).reduce((sum, recipe, offset) => sum + layerExtras(config, recipe, decoration.size, index + offset), 0); return <li key={index} className={`flex items-center gap-1 rounded-2xl border-2 p-2 ${active === index ? "border-[#aed137] bg-[#f7fbe9]" : "border-[#f1eaf7]"}`}>
              <button type="button" aria-pressed={active === index} onClick={() => setActive(index)} className="flex min-w-0 flex-1 items-center gap-3 text-left text-sm text-[#69429a]"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eee5f7] font-bold">{index + 1 < layers.length ? `${index + 1}–${index + 2}` : index + 1}</span><span className="min-w-0"><strong>{(config.ingredientPrices || config.catalogPricing) ? money(groupTotal) : groupLabel(index)}</strong><span className="block truncate text-xs text-gray-500">{[...(item.cakeType === "MEAT" ? [ingredientLabel(item.selectedAnimal)] : []), ...item.selectedVegetables.map(ingredientLabel)].join(" · ")}</span></span></button>
              <button type="button" disabled={index + 2 >= layers.length} aria-label={lt("up")} onClick={() => move(index, 1)} className="rounded-xl p-2 text-[#69429a] disabled:opacity-20"><ChevronUp size={16} /></button>
              <button type="button" disabled={index === 0} aria-label={lt("down")} onClick={() => move(index, -1)} className="rounded-xl p-2 text-[#69429a] disabled:opacity-20"><ChevronDown size={16} /></button>
              <button type="button" disabled={layers.length <= config.minLayers} aria-label={`${lt("remove")} · ${lt("layer", { n: index + 1 })}`} onClick={() => removeLayer(index)} className="rounded-xl p-2 text-[#a88bbf] disabled:opacity-20"><Trash2 size={16} /></button>
            </li>;})}</ol>
          </section>
          {selection && <section data-cake-guide-step="1" ref={node => { guideSections.current[1] = node; }} className={`cake-guide-section space-y-4 rounded-3xl border border-[#eee6f5] bg-white p-4${guided(1)}`}>{guideTip(1)}<h2 className="font-bold text-[#69429a]">{groupLabel(active!)}</h2>
            {layers.length > 1 && <button type="button" aria-pressed={sharedRecipe} className={button(sharedRecipe)} onClick={() => {
              setSharedRecipe(!sharedRecipe);
              if (sharedRecipe) return;
              const recipe = layers[active!];
              setLayers(old => old.map(() => ({ ...recipe, selectedVegetables: [...recipe.selectedVegetables] })));
              setError("");
            }}>{lt("applyRecipeToAll")}{sharedRecipe && <span aria-hidden="true"> ✓</span>}</button>}
            <div className="flex flex-wrap gap-2">{(["MEAT", "VEGETABLES", "FRUIT"] as const).map(type => <button key={type} type="button" onClick={() => { if (selection.cakeType === type) return; patch({ cakeType: type, selectedAnimal: type === "MEAT" ? (selection.selectedAnimal || "CHICKEN") : "", selectedVegetables: type === "FRUIT" ? ["APPLE", "BANANA"] : ["POTATO", "CARROT"] }); }} aria-pressed={selection.cakeType === type} className={button(selection.cakeType === type)}>{t(type)}</button>)}</div>
            {selection.cakeType === "MEAT" && <div className="flex flex-wrap gap-2">{LAYER_MEAT.map(key => <button key={key} type="button" onClick={() => patch({ selectedAnimal: key })} aria-pressed={selection.selectedAnimal === key} className={button(selection.selectedAnimal === key)}>{ingredientLabel(key)}</button>)}</div>}
            <div><p className="mb-2 text-xs text-[#9984ac]">{lt("twoVegetables")}</p><div className="flex flex-wrap gap-2">{(selection.cakeType === "FRUIT" ? LAYER_FRUIT : LAYER_VEGETABLES).map(key => <button key={key} type="button" aria-pressed={selection.selectedVegetables.includes(key)} onClick={() => patch({ selectedVegetables: toggleLayerIngredient(selection.selectedVegetables, key) })} className={button(selection.selectedVegetables.includes(key))}>{ingredientLabel(key)}</button>)}</div></div>
          </section>}
          <section data-cake-guide-step="3" ref={node => { guideSections.current[3] = node; }} className={`cake-guide-section space-y-3 rounded-3xl border border-[#eee6f5] bg-white p-4${guided(3)}`}>{guideTip(3)}<h2 className="font-bold text-[#69429a]">{lt("decoration")}</h2>
            {guideTip(2)}
            <div data-cake-guide-step="2" ref={node=>{guideSections.current[2]=node;}} className="grid grid-cols-3 gap-2">{([['NONE', 'noCream'], ['TOP', 'topCream'], ['FULL', 'coated']] as const).map(([mode, label]) => <button type="button" key={mode} aria-pressed={decoration.coating === mode} onClick={() => setDecoration(old => ({ ...old, coating: mode }))} className={button(decoration.coating === mode)}>{lt(label)}</button>)}</div>
            <div className="cake-cream-reveal" style={{display:"grid",gridTemplateRows:decoration.coating!=="NONE"?"1fr":"0fr",opacity:decoration.coating!=="NONE"?1:0}} aria-hidden={decoration.coating==="NONE"} inert={decoration.coating==="NONE"}><div style={{overflow:"hidden",minHeight:0}}><div className="space-y-3 pt-2"><h3 className="text-sm font-bold text-[#69429a]">{lt("cream")}</h3>
            <div className="flex flex-wrap gap-2">{["DAIRY", "PLANTBASED", "PLANTBASEDMILK"].map(key => <button key={key} type="button" aria-pressed={decoration.creamType === key} onClick={() => setDecoration(old => ({ ...old, creamType: key }))} className={button(decoration.creamType === key)}>{ingredientLabel(key)}</button>)}</div>
            {decoration.creamType==="DAIRY"&&<div role="group" aria-label={lt("creamShade")} className="flex flex-wrap gap-2">{DAIRY_COLORS.map(color=><button type="button" key={color.id} title={lt(`color${color.id}`)} aria-label={`${lt("creamShade")} · ${lt(`color${color.id}`)}`} aria-pressed={(decoration.creamColor??"WHITE")===color.id} onClick={()=>setDecoration(old=>({...old,creamColor:color.id}))} className={`h-9 w-9 rounded-full border-2 p-1 ${(decoration.creamColor??"WHITE")===color.id?"border-[#69429a] ring-2 ring-[#aed13766]":"border-[#eee6f5]"}`}><span className="block h-full w-full rounded-full border border-black/10" style={{background:color.value}}/></button>)}</div>}

            </div></div></div>

            <div className="grid grid-cols-2 gap-2"><button type="button" aria-pressed={!!decoration.nameText && !decoration.dogPortrait && !decoration.dogTopper} onClick={() => setDecoration(old => ({ ...old, nameText: !(old.nameText && !old.dogPortrait && !old.dogTopper), dogPortrait: false, dogTopper:false, christmasTree:false }))} className={button(!!decoration.nameText && !decoration.dogPortrait && !decoration.dogTopper)}><Type size={19} className="mx-auto mb-1" />{lt("nameOnly")}<span className="block text-xs font-normal">{displayPrice(designPrices.nameText)}</span></button><button type="button" aria-pressed={decoration.dogPortrait} onClick={() => setDecoration(old => ({ ...old, nameText: !old.dogPortrait, dogPortrait: !old.dogPortrait, dogTopper:false, christmasTree:false }))} className={button(decoration.dogPortrait)}><Camera size={19} className="mx-auto mb-1" />{lt("photoName")}<span className="block text-xs font-normal">{displayPrice(designPrices.dogPortrait)}</span></button></div>
            <button
              type="button"
              aria-pressed={!!decoration.christmasTree}
              onClick={() => setDecoration(old => ({
                ...old,
                christmasTree: !old.christmasTree,
                nameText: false,
                dogPortrait: false,
                dogTopper: false,
              }))}
              className={`${button(!!decoration.christmasTree)} w-full`}
            >
              <TreePine size={19} className="mx-auto mb-1" />
              {lt("christmasTree")}<span className="block text-xs font-normal">{displayPrice(designPrices.christmasTree)}</span>
            </button>
            <button type="button" aria-pressed={!!decoration.dogTopper} onClick={()=>setDecoration(old=>({...old,dogTopper:!old.dogTopper,christmasTree:false,dogPortrait:false,nameText:!old.dogTopper}))} className={`${button(!!decoration.dogTopper)} w-full`}><Camera size={19} className="mx-auto mb-1"/>{lt("paperTopper")}<span className="block text-xs font-normal">{displayPrice(designPrices.dogTopper)}</span></button>
            {decoration.nameText && <input type="text" maxLength={40} aria-label={lt("petName")} placeholder={lt("petName")} value={decoration.petName ?? ""} onChange={e => setDecoration(old => ({ ...old, petName: e.target.value }))} className="w-full rounded-2xl border border-purple-200 px-4 py-3 text-sm outline-none focus:border-[#aed137]" />}
            <div className="space-y-2"><h3 className="text-sm font-bold text-[#69429a]">{lt("seasonal")}</h3><div className="grid grid-cols-3 gap-2"><button type="button" aria-pressed={!decoration.paws&&(!decoration.seasonal||decoration.seasonal==="NONE")} onClick={()=>setDecoration(old=>({...old,paws:false,seasonal:"NONE"}))} className={button(!decoration.paws&&(!decoration.seasonal||decoration.seasonal==="NONE"))}><span className="mb-1 block text-xl" aria-hidden="true">—</span>{lt("noSideDesign")}</button><button type="button" aria-pressed={decoration.paws} onClick={() => setDecoration(old => ({ ...old, paws: !old.paws, seasonal:"NONE", bones: false }))} className={button(decoration.paws)}><span><PawPrint size={18} className="mr-2 inline" />{lt("paws")}</span><span className="text-xs font-normal">{displayPrice(designPrices.paws)}</span></button>{(["SNOWFLAKES","TREES","HEARTS"] as const).map(seasonal=><button type="button" key={seasonal} aria-pressed={!decoration.paws&&(decoration.seasonal??"NONE")===seasonal} onClick={()=>setDecoration(old=>({...old,seasonal,paws:false}))} className={button(!decoration.paws&&(decoration.seasonal??"NONE")===seasonal)}><span className="mb-1 block text-xl" aria-hidden="true">{seasonal==="SNOWFLAKES"?"❄":seasonal==="TREES"?"🌲":seasonal==="HEARTS"?"♥":"—"}</span>{lt(seasonal)}<span className="block text-xs font-normal">{displayPrice(designPrices.sideSeasonal)}</span></button>)}</div></div>
            <div className="space-y-2"><h3 className="text-sm font-bold text-[#69429a]">{lt("patterns")}</h3><div className="grid grid-cols-2 gap-2">{CAKE_PATTERNS.map(pattern=><button key={pattern} type="button" aria-pressed={(decoration.pattern??"NONE")===pattern} onClick={()=>setDecoration(old=>({...old,pattern,patternColor:["LILAC","GOLD","BERRY","ROSE","BLUE","SAGE"].includes(old.patternColor??"")?old.patternColor:"LILAC"}))} className={button((decoration.pattern??"NONE")===pattern)}>
              <svg viewBox="0 0 84 48" className="mx-auto mb-2 h-14 w-full" aria-hidden="true"><rect x="5" y="3" width="74" height="42" rx="9" fill="#f9f2e7"/>{pattern==="NONE"?<path d="M29 25H55" stroke="#c8b7d7" strokeWidth="2"/>:<>{[25,57].map(x=><g key={x} transform={`translate(${x} 22)`}><CakePatternMotif pattern={pattern} color={PATTERN_COLORS.find(c=>c.id===decoration.patternColor)?.value||"#b494cd"}/></g>)}</>}</svg>
              <span className="block text-xs">{lt(pattern)}</span>{pattern!=="NONE"&&<span className="block text-xs font-normal">{displayPrice(designPrices[pattern])}</span>}
            </button>)}</div>
              {decoration.pattern&&decoration.pattern!=="NONE"&&<div role="group" aria-label={lt("patternColor")} className="flex flex-wrap items-center gap-2 pt-1">{PATTERN_COLORS.filter(color=>["LILAC","GOLD","BERRY","ROSE","BLUE","SAGE"].includes(color.id)).sort((a,b)=>["LILAC","GOLD","BERRY","ROSE","BLUE","SAGE"].indexOf(a.id)-["LILAC","GOLD","BERRY","ROSE","BLUE","SAGE"].indexOf(b.id)).map(color=><button type="button" key={color.id} aria-label={lt(`color${color.id}`)} title={lt(`color${color.id}`)} aria-pressed={(decoration.patternColor??"AUTO")===color.id} onClick={()=>setDecoration(old=>({...old,patternColor:color.id}))} className={`h-9 w-9 rounded-full border-2 p-1 transition ${(decoration.patternColor??"AUTO")===color.id?"border-[#69429a] ring-2 ring-[#aed13766]":"border-[#eee6f5]"}`}><span className="block h-full w-full rounded-full border border-black/10" style={{background:color.value||"linear-gradient(135deg,#fffaf0 50%,#b494cd 50%)"}}/></button>)}</div>}
            </div>
            {(decoration.dogPortrait || decoration.dogTopper) && <p className="text-xs text-[#9984ac]">{lt("dogNote")}</p>}
          </section>
          <details className="rounded-3xl border border-[#eee6f5] bg-white p-4"><summary className="cursor-pointer text-sm font-semibold text-[#69429a]">{lt("moreDesign")}</summary><div className="mt-3 space-y-3"><textarea maxLength={2000} aria-label={lt("customDesign")} placeholder={lt("customDesign")} value={decoration.customRequest ?? ""} onChange={e => setDecoration(old => ({ ...old, customRequest: e.target.value }))} className="w-full rounded-2xl border border-purple-200 p-3 text-sm" /><a href={`https://wa.me/37433775750?text=${encodeURIComponent(`${product.name} · ${layers.length} ${lt("layers")}\n${decoration.customRequest ?? ""}`)}`} target="_blank" rel="noopener noreferrer" className="inline-block rounded-2xl bg-[#69429a] px-4 py-2 text-sm text-white">{lt("sendDesign")}</a><p className="text-xs text-[#9984ac]">{lt("quote")}</p></div></details>
        </fieldset>
        <div data-cake-guide-step="4" data-scroll-hidden={scrollingDown && guideStep !== 4 && !error} ref={node => { guideSections.current[4] = node; }} className={`layered-cart-summary cake-guide-section md:sticky md:bottom-3 z-30 space-y-2 md:space-y-3 rounded-2xl md:rounded-3xl border border-[#e9def2] bg-white p-3 md:p-4 shadow-lg shadow-purple-100/60${guided(4)}`}>{guideTip(4)}
          <div className="layered-cart-price flex items-center justify-between gap-3"><span className="text-sm font-bold text-[#69429a]">{lt("total")}</span><strong className="text-base md:text-xl text-[#69429a]" aria-live="polite">{(config.ingredientPrices || config.catalogPricing) && designReady ? money(total * Math.max(0, quantity)) : lt("pricePending")}</strong></div>
          <details className="layered-cart-breakdown text-xs text-[#9984ac]"><summary className="cursor-pointer">{lt("recipeTotal")} · {lt("decoration")}</summary><div className="mt-1 flex justify-between"><span>{money(extras)}</span><span>{designReady ? money(designTotal) : lt("pricePending")}</span></div></details>
          <div className="layered-cart-actions flex gap-2"><input type="number" aria-label={lt("quantity")} min="1" max="10000" step="1" value={quantity || ""} onChange={e => setQuantity(Number.isSafeInteger(e.target.valueAsNumber) ? e.target.valueAsNumber : 0)} className="w-12 md:w-16 rounded-xl border border-purple-100 p-2 text-center text-[#69429a]" /><button type="button" disabled={adding || !ready || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10000} onClick={() => void add()} className="min-h-11 flex-1 rounded-xl bg-[#69429a] px-3 py-2 md:px-4 md:py-3 text-sm font-bold text-white disabled:opacity-40">{adding ? t("loading") : !(config.ingredientPrices || config.catalogPricing) || !designReady ? lt("pricePending") : !nameReady ? lt("petName") : layers.length < config.minLayers ? lt("minimum", { n: config.minLayers }) : lt("addCart")}</button></div>
          {decoration.customRequest?.trim() && <p className="text-xs text-[#9984ac]">{lt("quote")}</p>}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
    <CakeBuilderSpotlight step={guideStep} onClose={finishGuide} closeLabel={lt("guideSkip")} onAdvance={() => setGuideStep(previous => previous === null || previous >= 4 ? null : previous + 1)} />
    {examplesOpen&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#271538]/55 p-3 backdrop-blur-sm sm:p-6" onClick={()=>setExamplesOpen(false)}><section role="dialog" aria-modal="true" aria-labelledby="cake-examples-title" className={`flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-3xl border border-[#eee6f5] bg-white shadow-2xl ${config.examples && config.examples.length>1?"max-w-3xl":"max-w-md"}`} onClick={event=>event.stopPropagation()}><div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#f1eaf7] px-5 py-4"><h2 id="cake-examples-title" className="text-lg font-bold text-[#69429a]">{lt("examples")}</h2><button autoFocus type="button" aria-label={lt("guideSkip")} onClick={()=>setExamplesOpen(false)} className="rounded-full bg-[#f6f1fa] p-2 text-[#69429a] transition-colors hover:bg-[#eee5f7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#69429a]"><X size={20}/></button></div>{config.examples?.length?<div className={`flex min-h-0 snap-x snap-mandatory gap-4 overflow-x-auto p-4 md:grid md:overflow-y-auto ${config.examples.length>1?"sm:grid-cols-2":"grid-cols-1"}`}>{config.examples.map(example=><figure key={example.id} className="w-full shrink-0 snap-center overflow-hidden rounded-2xl border border-[#eee6f5] bg-[#faf8fc]"><img src={example.image} alt={example.name} className="mx-auto block max-h-[65dvh] w-full object-contain"/><figcaption className="border-t border-[#eee6f5] px-4 py-2.5 text-center text-sm font-semibold text-[#69429a]">{example.name}</figcaption></figure>)}</div>:<p className="py-8 text-center text-sm text-[#9984ac]">{lt("noExamples")}</p>}</section></div>}
    <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} orderInfo={orderInfo} />
    <style>{`.cake-cream-reveal{transition:grid-template-rows .28s ease,opacity .22s ease}.cake-guide-section{scroll-margin-top:112px}.cake-step-glow{box-shadow:0 0 0 3px #aed13766,0 0 22px #aed13730;animation:cake-guide-glow 2.6s ease-in-out infinite}.cake-guide-arrow{animation:cake-guide-bob 1.6s ease-in-out infinite}@keyframes cake-guide-glow{50%{box-shadow:0 0 0 5px #aed13733,0 0 28px #69429a18}}@keyframes cake-guide-bob{50%{transform:translateY(3px)}}@media(prefers-reduced-motion:reduce){.cake-step-glow,.cake-guide-arrow{animation:none}.cake-cream-reveal{transition:none}}.layered-preview-art{max-height:480px}@media(max-width:767px){.cake-guide-section{scroll-margin-top:84px}.layered-builder-preview{display:block;position:sticky;top:64px;z-index:35;min-width:0}.layered-builder-preview[data-guide-active="true"]{position:relative;top:auto;z-index:auto}.layered-builder-preview .layered-preview{padding:8px 12px;border-radius:22px;box-shadow:0 8px 24px #69429a15}.layered-builder-preview .layered-preview-art{height:min(var(--mobile-cake-height),34svh);width:100%}.layered-builder-content{padding-bottom:calc(130px + env(safe-area-inset-bottom,0px))}.layered-cart-summary{position:fixed;bottom:max(8px,env(safe-area-inset-bottom,0px));left:12px;right:12px;z-index:40;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2.6fr);align-items:center;gap:6px 8px;padding:8px 10px}.layered-cart-summary[data-scroll-hidden="true"]:not(:focus-within){visibility:hidden;pointer-events:none}.layered-cart-summary.space-y-2>*{margin:0}.layered-cart-price{grid-column:1;grid-row:1;display:flex;flex-direction:column;align-items:flex-start;gap:2px}.layered-cart-price span{font-size:11px;line-height:1.2}.layered-cart-price strong{font-size:14px;line-height:1.2}.layered-cart-actions{grid-column:2;grid-row:1;min-width:0;gap:5px}.layered-cart-actions input{width:37px;padding:2px;font-size:16px}.layered-cart-actions button{line-height:1.2;font-size:12px}.layered-cart-breakdown,.layered-cart-summary>p{grid-column:1/-1}}`}</style>
  </main>;
}
