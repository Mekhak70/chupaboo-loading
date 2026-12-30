
"use client";

import { trackProductView } from "@/lib/product-view";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { useCart } from "@/components/cart-context";
import { CartDrawer } from "@/components/CartDrawer";
import { supabase } from "@/lib/supabase";
import {
  holidayBoxPrice, holidayBoxId, type HolidaySize,
  HOLIDAY_MEATS,
} from "@/lib/holiday-box";
import { Gift, ShoppingBag } from "lucide-react";
import largeBox from "@/public/holiday-box-large.jpg";
import cookieBox from "@/public/holiday-box-cookies.jpg";
import smallBox from "@/public/holiday-box.png";
import partyShop from "@/public/new-year-set.png";


type Kind = "tree" | "blinchiks" | "dolma" | "ham";
const PLACEHOLDER_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Ctext x='200' y='200' font-family='Arial' font-size='16' fill='%239ca3af' text-anchor='middle' dy='.3em'%3ENo Image%3C/text%3E%3C/svg%3E";


type Product = {
  id: string;
  name: string;
  image: string;
  stock: number;
  kind: Kind;
};

const BOX_KINDS: Kind[] = [
  "blinchiks",
  "tree",
  "dolma",
  "ham",
];

const copy = {
  hy: {
    classic: "Դասական", cookies: "Մինի տոնական տորթերով",
    size: "Ընտրիր բոքսի չափը", small: "Փոքր բոքս", large: "Մեծ բոքս", extra: "Տոնական մինի տորթեր",
    title: "Ամանորյա սեթ",
    intro: "Տոնական հյուրասիրություններ քո շան համար։",
    composition: "Բոքսի բաղադրությունը",
    tree: "Տոնածառ",
    blinchiks: "3 հատ նրբաբլիթ",
    dolma: "3 հատ տոլմա",
    ham: "Բուդիկ",
    meat: "Ընտրիր մսի տեսակը",
    box: "Ամանորյա սեթ",
    total: "Ընդհանուր արժեքը",
    add: "Ավելացնել զամբյուղ",
    loading: "Բեռնվում է…",
    error: "Չհաջողվեց բեռնել ապրանքները։",
    retry: "Կրկին փորձել",
    unavailable: "Ժամանակավորապես առկա չէ",
    included: "4 տեսակի հյուրասիրություն",
    currency: "֏",
    vegetables: "Գազար և դդում",
    meats: ["Հավ", "Տավար", "Գառ", "Հնդկահավ", "Սաղմոն"],
  },
  en: {
    classic: "Classic", cookies: "With festive mini cakes",
    size: "Choose a box size", small: "Small box", large: "Large box", extra: "Festive mini cakes",
    title: "New Year Party Box",
    intro: "Festive treats for your dog.",
    composition: "What's inside",
    tree: "Christmas tree",
    blinchiks: "3 crepes",
    dolma: "3 dog dolmas",
    ham: "Mini pork ham",
    meat: "Choose the meat",
    box: "New Year Party Box",
    total: "Total price",
    add: "Add to cart",
    loading: "Loading…",
    error: "Unable to load products.",
    retry: "Try again",
    unavailable: "Temporarily unavailable",
    included: "4 festive treats",
    currency: "AMD",
    vegetables: "Carrot and pumpkin",
    meats: ["Chicken", "Beef", "Lamb", "Turkey", "Salmon"],
  },
  ru: {
    classic: "Классический", cookies: "С праздничными мини-тортами",
    size: "Выберите размер бокса", small: "Маленький бокс", large: "Большой бокс", extra: "Праздничные мини-торты",
    title: "Новогодний бокс",
    intro: "Праздничные угощения для вашей собаки.",
    composition: "Состав бокса",
    tree: "Ёлочка",
    blinchiks: "3 блинчика",
    dolma: "3 долмы",
    ham: "Мини свиной окорок",
    meat: "Выберите вид мяса",
    box: "Новогодний бокс",
    total: "Общая стоимость",
    add: "Добавить в корзину",
    loading: "Загрузка…",
    error: "Не удалось загрузить товары.",
    retry: "Повторить",
    unavailable: "Временно нет в наличии",
    included: "4 вида угощений",
    currency: "AMD",
    vegetables: "Морковь и тыква",
    meats: ["Курица", "Говядина", "Баранина", "Индейка", "Лосось"],
  },
  pl: {
    classic: "Klasyczny", cookies: "Ze świątecznymi minitorcikami",
    size: "Wybierz rozmiar zestawu", small: "Mały zestaw", large: "Duży zestaw", extra: "Świąteczne minitorciki",
    title: "Świąteczny box",
    intro: "Świąteczne przysmaki dla Twojego psa.",
    composition: "Zawartość boxu",
    tree: "Choinka",
    blinchiks: "3 naleśniki",
    dolma: "3 dolmy",
    ham: "Mini szynka wieprzowa",
    meat: "Wybierz rodzaj mięsa",
    box: "Świąteczny box",
    total: "Cena całkowita",
    add: "Dodaj do koszyka",
    loading: "Ładowanie…",
    error: "Nie udało się załadować produktów.",
    retry: "Spróbuj ponownie",
    unavailable: "Chwilowo niedostępny",
    included: "4 rodzaje przysmaków",
    currency: "AMD",
    vegetables: "Marchew i dynia",
    meats: ["Kurczak", "Wołowina", "Jagnięcina", "Indyk", "Łosoś"],
  },
};

const icons: Record<Kind, string> = {
  tree: "🎄",
  blinchiks: "🥞",
  dolma: "🥬",
  ham: "🍖",
};

function classifyKind(
  ingredients: string | null,
  name: string
): Kind | null {
  const prefix = "holiday-box:";

  const kind = ingredients?.startsWith(prefix)
    ? ingredients.slice(prefix.length)
    : null;

  if (
    kind === "tree" ||
    kind === "blinchiks" ||
    kind === "dolma" ||
    kind === "ham"
  ) {
    return kind;
  }
  if (/տոնածառ|christmas tree|ёлоч|choinka/i.test(name))
    return "tree";

  if (/բլինչ|նրբաբլիթ|crepe|blinch|блин|naleś/i.test(name))
    return "blinchiks";

  if (/տոլմ|dolma|tolma|долм/i.test(name))
    return "dolma";

  if (/խոզ|բուդիկ|բուդ|բութ|pork|ham\b|окорок|свин|szynk/i.test(name))
    return "ham";

  return null;
}

export default function HolidayBox() {
  const { language } = useLanguage();
  const { addToCart, orderInfo } = useCart();

  const t = copy[language];

  const [size, setSize] = useState<HolidaySize>("small");
  const [smallVariant, setSmallVariant] = useState<"classic" | "cookies">("classic");
  const cookies = size === "small" && smallVariant === "cookies";
  const smallPhoto = smallVariant === "cookies" ? cookieBox : smallBox;
  const holidaybox = size === "large" ? largeBox : smallPhoto;
  const boxLabel = size === "large" ? t.large : `${t.small} · ${t[smallVariant]}`;
  useEffect(() => { trackProductView("holiday-box"); }, []);
  const [meat, setMeat] = useState("CHICKEN");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(false);

      try {
        const list: Product[] = [];

        for (let offset = 0; ; offset += 500) {
          const { data, error } = await supabase
            .from("catalog_products")
            .select(
              "id,name,image_path,stock_quantity,ingredients"
            )
            .eq("section", "available")
            .eq("is_active", true)
            .order("sort_order")
            .order("id")
            .range(offset, offset + 499)
            .abortSignal(controller.signal);

          if (error) throw error;

          for (const row of data ?? []) {
            const kind = classifyKind(
              row.ingredients,
              row.name
            );

            if (!kind) continue;

            const stock = Number(row.stock_quantity);

            const requiredStock =
              kind === "blinchiks" || kind === "dolma" ? 3 : 1;

            if (!Number.isFinite(stock) || stock < requiredStock)
              continue;

            const path = String(row.image_path || "");

            const image = path
              ? /^https?:\/\//.test(path)
                ? path
                : supabase.storage
                    .from("catalog-images")
                    .getPublicUrl(path).data.publicUrl
              : "";

            list.push({
              id: row.id,
              name: row.name,
              image,
              stock,
              kind,
            });
          }

          if (!data || data.length < 500) break;
        }

        if (!controller.signal.aborted) {
          setProducts(list);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => controller.abort();
  }, [retry]);

  // Բոքսի ֆիքսված բաղադրությունը
  const kinds: Kind[] = cookies ? ["blinchiks"] : BOX_KINDS;
  const contents: (Kind | "extra")[] = cookies || size === "large" ? [...kinds, "extra"] : kinds;
  const boxProducts = kinds.map((kind) =>
    products.find((product) => product.kind === kind)
  ).filter((product): product is Product => !!product);

  const isAvailable =
    boxProducts.length === kinds.length &&
    !loading &&
    !error;

  // Գինը փոխվում է ըստ ընտրված մսի տեսակի
  const total = holidayBoxPrice(meat, size);

  const selectedMeatLabel =
    t.meats[HOLIDAY_MEATS.findIndex((key) => key === meat)];

  const money = (value: number) =>
    `${new Intl.NumberFormat(language).format(value)} ${t.currency}`;

  function add() {
    if (!isAvailable) return;

    addToCart({
      id: holidayBoxId(meat, size, cookies),
      name: `${t.box} — ${boxLabel} · ${selectedMeatLabel}`,
      image: holidaybox.src,
      price: total,
      quantity: 1,
      ingredient: meat,
      options: {
        holidayBox: true,
        holidaySize: size,
        ...(cookies ? { holidayVariant: "cookies" } : {}),
        selectedAnimal: meat,
      },
    });

    setOpen(true);
  }

  
  return (
    <main className="relative min-h-[calc(100svh-64px)] overflow-hidden bg-gradient-to-b from-[#783B9C] via-[#603585] to-[#684194]">
        <section>
                <img
                  src={partyShop.src}
                  alt="Party Shop"
                  className="w-full h-[auto] object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
                  }}
                />
              </section>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,#a447ce55,transparent_55%),radial-gradient(ellipse_at_bottom_right,#ffe50015,transparent_45%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 32 }, (_, i) => (
          <span key={i} className="absolute text-white/10" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 100}%`, fontSize: 16 + (i % 4) * 9 }}>✦</span>
        ))}
      </div>
      <div className="relative mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:flex lg:min-h-[calc(100svh-64px)] lg:flex-col lg:justify-center lg:py-4">
        <header className="mb-4 text-center lg:mb-3">
          
          <h1
            className="mb-2 text-[clamp(2rem,4vw,3.5rem)] font-black leading-[1.12] tracking-[-0.035em] text-[#ffe500]"
            style={{
              fontFamily: 'var(--font-chupaboo, inherit)',
              WebkitTextStroke: '1px currentColor',
              paintOrder: 'stroke fill',
              textShadow: '0 3px 0 rgba(0,0,0,0.08)',
            }}
          >
            {language === "hy" ? (
              <img
                src="data:image/png;base64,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"
                alt={t.title}
                className="mx-auto block h-auto w-[min(100%,420px)]"
              />
            ) : t.title}
          </h1>
          
          <div className="mb-1 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#ffe500]">
            <Gift size={17} /> CHUPABOO · {t[size]}
          </div>
          <p className="mt-1 text-xs text-white/85 sm:text-sm">{t.intro}</p>
        </header>
        <fieldset className="mx-auto mb-4 w-full max-w-[520px]">
          <legend className="mb-2 w-full text-center text-sm font-bold text-white">{t.size}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["small", "large"] as const).map((key) => (
              <button key={key} type="button" aria-pressed={size === key}
                onClick={() => { setSize(key); trackProductView("holiday-box", key === "large" ? key : smallVariant); }}
                className={`flex items-center gap-2 rounded-2xl border-2 p-2 text-left transition-colors sm:gap-3 ${size === key
                  ? "border-[#ffe500] bg-white text-[#603585] shadow-lg"
                  : "border-white/40 bg-white/10 text-white hover:bg-white/20"}`}>
                <img src={(key === "large" ? largeBox : smallPhoto).src} alt="" className="h-14 w-11 shrink-0 rounded-lg object-cover sm:h-16 sm:w-14" />
                <span className="text-xs font-bold sm:text-base">{t[key]}
                  <span className="mt-1 block font-black tabular-nums">{money(holidayBoxPrice(meat, key))}</span>
                </span>
              </button>
            ))}
          </div>
          {size === "small" && (
            <div role="group" aria-label={t.small} className="mt-2 flex gap-1 rounded-2xl bg-white/15 p-1">
              {(["classic", "cookies"] as const).map(variant => (
                <button key={variant} type="button" aria-pressed={smallVariant === variant}
                  onClick={() => { setSmallVariant(variant); trackProductView("holiday-box", variant); }}
                  className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl p-2 text-xs font-bold sm:flex-row sm:gap-3 sm:text-sm ${smallVariant === variant ? "bg-white text-[#603585] shadow" : "text-white hover:bg-white/10"}`}>
                  <img src={(variant === "cookies" ? cookieBox : smallBox).src} alt="" className="h-14 w-12 rounded-lg object-cover" />
                  <span className="max-w-full break-words">{t[variant]}</span>
                </button>
              ))}
            </div>
          )}
        </fieldset>
        <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-5 lg:mx-auto lg:w-full lg:max-w-[960px]">
          <section className="mx-auto flex w-full min-w-0 max-w-[480px] lg:max-w-none">
            <figure className="flex w-full flex-col overflow-hidden rounded-[28px] bg-[#69429a] p-2 shadow-2xl sm:p-2">
              <div className="relative min-h-0 flex-1 overflow-hidden rounded-[20px] lg:min-h-[240px]">
                <div className="flex items-center justify-center lg:absolute lg:inset-0">
                  <img
                    src={holidaybox.src}
                    alt={boxLabel}
                    width={holidaybox.width}
                    height={holidaybox.height}
                    className="block h-auto w-full rounded-[20px] lg:max-h-full lg:w-auto lg:max-w-full"
                  />
                </div>
              </div>
              <figcaption className="px-3 py-2 text-center text-xs font-bold text-white sm:text-sm">{t.box} · {boxLabel}</figcaption>
            </figure>
          </section>
          <section className="flex min-w-0 flex-col rounded-[28px] bg-white p-4 text-[#69429a] shadow-2xl sm:p-4">

          {/* Price and meat selection */}
          <div className="rounded-[20px] bg-[#f5f0f8] p-3">
  
            <h2 className="mb-2 text-sm font-extrabold">
              {t.meat}
            </h2>
  
            <div className="mb-2 text-2xl font-black tabular-nums">
              {money(total)}
            </div>
  
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
  
              {HOLIDAY_MEATS.map((key, index) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={meat === key}
                  onClick={() => { setMeat(key); trackProductView("holiday-box", (size === "large" ? size : smallVariant) + ":" + key); }}
                  className={`rounded-2xl border px-2 py-1.5 text-sm font-bold transition-all duration-200 ${
                    meat === key
                      ? "border-[#69429a] bg-[#69429a] text-white shadow-md"
                      : "border-purple-100 bg-white text-[#69429a] hover:border-[#69429a]"
                  }`}
                >
                  {t.meats[index]}
                  <span className="mt-1 block text-xs font-medium">
                    {t.vegetables}
                  </span>
                  <span className="mt-1 block text-xs font-medium opacity-80">
                    {money(holidayBoxPrice(key, size))}
                  </span>
                </button>
              ))}
  
            </div>
          </div>
  
          {/* Box composition */}
          <div className="mt-3">
            <h2 className="mb-2 text-lg font-extrabold">
              {t.composition}
            </h2>
  
            {loading ? (
              <p role="status" className="py-6 text-center">
                {t.loading}
              </p>
            ) : error ? (
              <div role="alert" className="rounded-2xl bg-purple-50 p-4">
                <p>{t.error}</p>
  
                <button
                  type="button"
                  onClick={() => setRetry((n) => n + 1)}
                  className="mt-2 font-bold underline"
                >
                  {t.retry}
                </button>
              </div>
            ) : (
              <div className={`grid gap-2 ${cookies ? "grid-cols-2" : "grid-cols-1 min-[380px]:grid-cols-2"}`}>
  
                {contents.map((kind) => {
                  const product = boxProducts.find(
                    (item) => item.kind === kind
                  );
  
                  return (
                    <article
                      key={kind}
                      className={`flex min-w-0 items-center rounded-2xl border border-[#eae1f0] bg-[#fcfafc] p-2 ${cookies ? "flex-col gap-1 text-center sm:flex-row sm:gap-3 sm:text-left" : "gap-3"} ${kind === "extra" && !cookies ? "col-span-full" : ""}`}
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f2edf6] sm:h-9 sm:w-9">
  
                        {product?.image ? (
                          <img
                            src={product.image}
                            alt={t[kind]}
                            className="h-full w-full object-contain p-1"
                          />
                        ) : (
                          <span className="text-3xl">
                            {kind === "extra" ? "🧁" : icons[kind]}
                          </span>
                        )}
  
                      </div>
  
                      <div>
                        <h3 className="text-xs font-extrabold leading-tight sm:text-sm">
                          {t[kind]}
                        </h3>
  
                        {kind !== "extra" && !product && (
                          <p className="mt-1 text-[10px] text-red-500">
                            {t.unavailable}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}

              </div>
            )}
          </div>
  
          {/* Order summary */}
          <div className="hidden min-h-3 flex-1 lg:block" />
          <div className="mt-3 rounded-[20px] border border-[#69429a]/15 bg-[#f5f0f8] p-3 lg:mt-auto">
  
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#69429a] text-white">
                <Gift size={24} />
              </div>
  
              <div>
                <h3 className="font-extrabold">
                  {t.box}
                </h3>
  
                <p className="mt-1 text-xs text-[#69429a]/70">
                  {boxLabel} · {selectedMeatLabel} · {t.vegetables}
                </p>
              </div>
            </div>
  
            <div className="my-2 border-t border-[#69429a]/10" />
  
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">
                {t.total}
              </span>
  
              <strong className="text-2xl font-black tabular-nums">
                {money(total)}
              </strong>
            </div>
  
            <button
              type="button"
              disabled={!isAvailable}
              onClick={add}
              className="mt-2 flex w-full items-center justify-center gap-3 rounded-2xl bg-[#69429a] px-4 py-2.5 text-sm font-extrabold text-white shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#57317e] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShoppingBag size={21} />
  
              {loading
                ? t.loading
                : !isAvailable
                  ? t.unavailable
                  : t.add}
            </button>
  
          </div>
        </section>
        </div>
      </div>
  
      <CartDrawer
        isOpen={open}
        onClose={() => setOpen(false)}
        orderInfo={orderInfo}
      />
    </main>
  );
  
}
