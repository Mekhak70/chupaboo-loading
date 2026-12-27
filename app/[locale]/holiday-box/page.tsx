
"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { useCart } from "@/components/cart-context";
import { CartDrawer } from "@/components/CartDrawer";
import { supabase } from "@/lib/supabase";
import {
  holidayBoxPrice,
  HOLIDAY_MEATS,
} from "@/lib/holiday-box";
import { Gift, ShoppingBag } from "lucide-react";
import holidaybox from "@/public/holiday-box.png";

type Kind = "tree" | "blinchiks" | "dolma" | "ham";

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
    title: "Ամանորյա սեթ",
    intro: "Տոնական հյուրասիրություններ քո շան համար։",
    composition: "Բոքսի բաղադրությունը",
    tree: "Տոնածառ",
    blinchiks: "3 հատ բլինչիկ",
    dolma: "3 հատ տոլմա",
    ham: "Փոքր խոզի բուդ",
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
    meats: ["Հավ", "Տավար", "Գառ", "Հնդկահավ", "Սաղմոն"],
  },
  en: {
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
    meats: ["Chicken", "Beef", "Lamb", "Turkey", "Salmon"],
  },
  ru: {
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
    meats: ["Курица", "Говядина", "Баранина", "Индейка", "Лосось"],
  },
  pl: {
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

  if (/բլինչ|crepe|blinch|блин|naleś/i.test(name))
    return "blinchiks";

  if (/տոլմ|dolma|tolma|долм/i.test(name))
    return "dolma";

  if (/խոզ|բուդ|բութ|pork|ham\b|окорок|свин|szynk/i.test(name))
    return "ham";

  return null;
}

export default function HolidayBox() {
  const { language } = useLanguage();
  const { addToCart, orderInfo } = useCart();

  const t = copy[language];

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

            if (!Number.isFinite(stock) || stock < 1)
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
  const boxProducts = BOX_KINDS.map((kind) =>
    products.find((product) => product.kind === kind)
  ).filter((product): product is Product => !!product);

  const isAvailable =
    boxProducts.length === BOX_KINDS.length &&
    !loading &&
    !error;

  // Գինը փոխվում է ըստ ընտրված մսի տեսակի
  const total = holidayBoxPrice(meat);

  const selectedMeatLabel =
    t.meats[HOLIDAY_MEATS.findIndex((key) => key === meat)];

  const money = (value: number) =>
    `${new Intl.NumberFormat(language).format(value)} ${t.currency}`;

  function add() {
    if (!isAvailable) return;

    addToCart({
      id: `holiday-box-${meat}`,
      name: `${t.box} — ${selectedMeatLabel}`,
      image: holidaybox.src,
      price: total,
      quantity: 1,
      ingredient: meat,
      options: {
        holidayBox: true,
        selectedAnimal: meat,
      },
    });

    setOpen(true);
  }

  
  return (
    <main className="relative min-h-[calc(100svh-64px)] overflow-hidden bg-gradient-to-br from-[#7950a5] via-[#69429a] to-[#57317e]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,#a447ce55,transparent_55%),radial-gradient(ellipse_at_bottom_right,#ffe50015,transparent_45%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {Array.from({ length: 32 }, (_, i) => (
          <span key={i} className="absolute text-white/10" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 100}%`, fontSize: 16 + (i % 4) * 9 }}>✦</span>
        ))}
      </div>
      <div className="relative mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:flex lg:min-h-[calc(100svh-64px)] lg:flex-col lg:justify-center lg:py-4">
        <header className="mb-4 text-center lg:mb-3">
          
          <h1 className="text-4xl font-black leading-tight tracking-tight text-[#ffe500] sm:text-4xl lg:text-3xl">{t.title}</h1>
          
          <div className="mb-1 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#ffe500]">
            <Gift size={17} /> CHUPABOO · {t.included}
          </div>
          <p className="mt-1 text-xs text-white/85 sm:text-sm">{t.intro}</p>
        </header>
        <div className="grid items-stretch gap-4 lg:grid-cols-2 lg:gap-5 lg:mx-auto lg:w-full lg:max-w-[960px]">
          <section className="mx-auto flex w-full min-w-0 max-w-[480px] lg:max-w-none">
            <figure className="flex w-full flex-col overflow-hidden rounded-[28px] bg-[#69429a] p-2 shadow-2xl sm:p-2">
              <div className="relative min-h-0 flex-1 overflow-hidden rounded-[20px] lg:min-h-[240px]">
              <img src={holidaybox.src} alt={t.title} width={holidaybox.width} height={holidaybox.height} className="block h-auto w-full rounded-[20px] lg:absolute lg:inset-0 lg:h-full lg:object-contain" />
              </div>
              <figcaption className="px-3 py-2 text-center text-xs font-bold text-white sm:text-sm">CHUPABOO · New Year Party Box</figcaption>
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
                  onClick={() => setMeat(key)}
                  className={`rounded-2xl border px-2 py-1.5 text-sm font-bold transition-all duration-200 ${
                    meat === key
                      ? "border-[#69429a] bg-[#69429a] text-white shadow-md"
                      : "border-purple-100 bg-white text-[#69429a] hover:border-[#69429a]"
                  }`}
                >
                  {t.meats[index]}
  
                  <span className="mt-1 block text-xs font-medium opacity-80">
                    {money(holidayBoxPrice(key))}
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
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2">
  
                {BOX_KINDS.map((kind) => {
                  const product = boxProducts.find(
                    (item) => item.kind === kind
                  );
  
                  return (
                    <article
                      key={kind}
                      className="flex items-center gap-3 rounded-2xl border border-[#eae1f0] bg-[#fcfafc] p-2 sm:p-2"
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
                            {icons[kind]}
                          </span>
                        )}
  
                      </div>
  
                      <div>
                        <h3 className="text-xs font-extrabold leading-tight sm:text-sm">
                          {t[kind]}
                        </h3>
  
                        {!product && (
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
                  {t.included} · {selectedMeatLabel}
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
