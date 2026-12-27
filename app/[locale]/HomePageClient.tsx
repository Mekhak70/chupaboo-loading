"use client";

import Image from "next/image";
import type { HomepageData } from "@/lib/homepage-data";
import { HelpCircle, CakeSlice, CreditCard, Clock } from "lucide-react";
import { Heart, Shield, Sparkles, PawPrint, Truck, Palette, X, ChevronLeft, ChevronRight, ShoppingCart } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { StaticImport } from "next/dist/shared/lib/get-img-props";
import { useCart } from "@/components/cart-context";
import { CartDrawer } from "@/components/CartDrawer";
import { motion, useInView, useAnimation } from "framer-motion";

const faqIcons = { HelpCircle, Heart, Truck, Shield, CakeSlice, PawPrint, CreditCard, Clock };

type Filter = "all" | "meat" | "vegetable" | "fruit" | "small" | "standart";

interface Product {
  id: string | number;
  name: string;
  image: string | StaticImport;
  category: Filter;
}

interface Ad {
  id: number;
  title: string;
  description: string;
  ctaText: string;
  ctaLink: string;
  icon: string;
  logo?: string;
  bgColor: string;
}

const PLACEHOLDER_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400' viewBox='0 0 400 400'%3E%3Crect width='400' height='400' fill='%23f3f4f6'/%3E%3Ctext x='200' y='200' font-family='Arial' font-size='16' fill='%239ca3af' text-anchor='middle' dy='.3em'%3ENo Image%3C/text%3E%3C/svg%3E";

// Scroll-triggered animation wrapper component
const ScrollReveal = ({ children, delay = 0, direction = "up", className = "" }: { children: React.ReactNode; delay?: number; direction?: "up" | "down" | "left" | "right"; className?: string }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, amount: 0.2, margin: "-50px" });
  const controls = useAnimation();

  const directions = {
    up: { y: 80, x: 0 },
    down: { y: -80, x: 0 },
    left: { x: 80, y: 0 },
    right: { x: -80, y: 0 },
  };

  useEffect(() => {
    if (isInView) {
      controls.start("visible");
    }
  }, [isInView, controls]);

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={controls}
      variants={{
        hidden: { opacity: 1, ...directions[direction] },
        visible: { opacity: 1, x: 0, y: 0, transition: { duration: 0.8, ease: "easeOut", delay } }
      }}
      className={className}
    >
      {children}

    </motion.div>
  );
};

// Staggered children wrapper
const StaggerContainer = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: { opacity: 1 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: 0.15,
            delayChildren: 0.2,
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const StaggerItem = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 1, y: 40 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface HomePageClientProps {
  initialData: HomepageData;
}

export default function HomePageClient({ initialData }: HomePageClientProps) {

  const [isHovering, setIsHovering] = useState(false);
  const scrollRef = useRef(null);
  const animationRef = useRef(null);
  const positionRef = useRef(0);
  const speed = 0.8;

  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (!scrollContainer) return;

    let lastTimestamp = 0;

    const animate = (timestamp: any) => {
      if (!lastTimestamp) {
        lastTimestamp = timestamp;
        //@ts-ignore
        animationRef.current = requestAnimationFrame(animate);
        return;
      }

      if (!isHovering) {
        positionRef.current -= speed;
        //@ts-ignore
        const halfWidth = scrollContainer.scrollWidth / 2;
        if (Math.abs(positionRef.current) >= halfWidth) {
          positionRef.current = 0;
        }
        //@ts-ignore
        scrollContainer.style.transform = `translateX(${positionRef.current}px)`;
      }

      lastTimestamp = timestamp;
      //@ts-ignore
      animationRef.current = requestAnimationFrame(animate);
    };
    //@ts-ignore
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isHovering, speed]);

  const { t, language } = useLanguage();
  const [filter, setFilter] = useState<Filter>("all");
  const [type, setType] = useState<string>("");
  const [creamType, setCreamType] = useState<string>("");
  const productsParty = initialData.productsParty;
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [currentImage, setCurrentImage] = useState<Record<string, number>>({});
  const products = initialData.products;
  const available = initialData.available;
  const faqs = initialData.faqs;
  const catalogError = initialData.catalogError;
  const faqError = initialData.faqError;

  // AD STATES - using sessionStorage
  const [currentAd, setCurrentAd] = useState<Ad | null>(null);
  const [isAdVisible, setIsAdVisible] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isAdClosedInSession, setIsAdClosedInSession] = useState(false);

  // HERO SLIDER STATE
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const autoPlayRef = useRef<NodeJS.Timeout | null>(null);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const adTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const { locale } = useParams();
  const SITE_URL = "https://www.chupaboo.com";

  const { addToCart, getItemCount, cart, orderInfo } = useCart();
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Hero banners are supplied exclusively by the admin-backed data loader.
  const heroSlides = initialData.slides ?? [];

  useEffect(() => {
    setCurrentSlide((prev) => heroSlides.length ? Math.min(prev, heroSlides.length - 1) : 0);
  }, [heroSlides.length]);

  // ADS
  const ads: Ad[] = useMemo(
    () => [
      {
        id: 1,
        title: "📢 Այստեղ կարող է լինել ձեր գովազդը #1",
        description: "Հասեք 1000+ հաճախորդների ամեն օր",
        ctaText: "Մանրամասն →",
        ctaLink: `https://www.chupaboo.com/${locale}/contact`,
        bgColor: "from-[#69429a] to-[#8b5fcf]",
        icon: "📢",
      },
      {
        id: 2,
        title: "🚕 Pet Taxi - Հոգատար փոխադրում կենդանիների համար",
        description: "Անվտանգ, հարմարավետ և սիրով: Երևանով և Հայաստանով:",
        ctaText: "Պատվիրել →",
        ctaLink: "https://pettaxi.am",
        bgColor: "from-[#4a90e2] to-[#2c5aa0]",
        icon: "🚕",
        logo: "/pet-taxi-ad-logo.jpg",
      },

    ],
    []
  );

  const features = [
    { icon: Heart, title: t("handmade"), description: t("handmadeDesc") },
    { icon: Shield, title: t("petSafe"), description: t("petSafeDesc") },
    { icon: Sparkles, title: t("freshDaily"), description: t("freshDailyDesc") },
  ];

  const filteredProducts = useMemo(() => {
    if (filter === "all") return products;
    return products.filter((product) => product.category === filter);
  }, [filter, products]);

  const [pendingImage, setPendingImage] = useState<string | null>(null);

  const handleSelectImage = (image: { src: string } | StaticImport) => {
    let src = "";
    if (typeof image === "object" && "src" in image) {
      src = (image as any).src || "";
    } else if (typeof image === "string") {
      src = image;
    }
    setPendingImage(src);
  };

  const whatsappMessage = pendingImage
    ? `${t("whatsappMessageTextOne")}

${type} ${creamType}։ ${t("imageLabel")} ${SITE_URL}${pendingImage.startsWith("/") ? pendingImage : "/" + pendingImage}`
    : t("whatsappMessageText");

  const whatsappLink = `https://wa.me/37433775750?text=${encodeURIComponent(whatsappMessage)}`;

  // AD LOGIC - using sessionStorage
  const showRandomAd = useCallback(() => {
    // Check sessionStorage - if closed in this session, don't show
    if (typeof window !== "undefined") {
      const adClosed = sessionStorage.getItem("chupaboo_ad_closed_session");
      if (adClosed === "true") {
        setIsAdClosedInSession(true);
        return;
      }
    }

    // Clear any existing timeout
    if (adTimeoutRef.current) {
      clearTimeout(adTimeoutRef.current);
      adTimeoutRef.current = null;
    }

    // Select random ad (different from current if possible)
    let randomIndex = Math.floor(Math.random() * ads.length);
    if (currentAd && ads[randomIndex].id === currentAd.id && ads.length > 1) {
      randomIndex = (randomIndex + 1) % ads.length;
    }

    const nextAd = ads[randomIndex];
    setCurrentAd(nextAd);
    setIsClosing(false);
    setIsAdVisible(true);

    // Auto-close after 8 seconds
    adTimeoutRef.current = setTimeout(() => {
      handleCloseAd();
    }, 8000);
  }, [ads, currentAd]);

  const handleCloseAd = useCallback(() => {
    if (isClosing || !isAdVisible) return;

    setIsClosing(true);

    // Save to sessionStorage that ad was closed in this session
    if (typeof window !== "undefined") {
      sessionStorage.setItem("chupaboo_ad_closed_session", "true");
    }
    setIsAdClosedInSession(true);

    // Hide after animation
    setTimeout(() => {
      setIsAdVisible(false);
      setIsClosing(false);
      if (adTimeoutRef.current) {
        clearTimeout(adTimeoutRef.current);
        adTimeoutRef.current = null;
      }
    }, 500);
  }, [isClosing, isAdVisible]);

  // Initialize ad system
  useEffect(() => {
    // Check sessionStorage
    if (typeof window !== "undefined") {
      const adClosed = sessionStorage.getItem("chupaboo_ad_closed_session");
      if (adClosed === "true") {
        setIsAdClosedInSession(true);
        return;
      }
    }

    // Show first ad after 2 seconds
    const initialTimeout = setTimeout(() => {
      showRandomAd();
    }, 2000);

    // Set interval for next ads (only if not closed in session)
    intervalRef.current = setInterval(() => {
      if (!isAdVisible && !isAdClosedInSession) {
        showRandomAd();
      }
    }, 12000);

    return () => {
      clearTimeout(initialTimeout);
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (adTimeoutRef.current) clearTimeout(adTimeoutRef.current);
    };
  }, [showRandomAd, isAdVisible, isAdClosedInSession]);

  // Clear sessionStorage when navigating away (optional - handled by browser)
  // This effect runs when component unmounts (user leaves page)
  useEffect(() => {
    return () => {
      // Don't clear sessionStorage on unmount - we want to keep it for the session
      // sessionStorage will be cleared automatically when browser tab is closed
    };
  }, []);

  // HERO SLIDER LOGIC
  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => heroSlides.length ? (prev + 1) % heroSlides.length : 0);
  }, [heroSlides.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => heroSlides.length ? (prev - 1 + heroSlides.length) % heroSlides.length : 0);
  }, [heroSlides.length]);

  useEffect(() => {
    if (!isAutoPlaying || heroSlides.length <= 1) return;

    // Start a fresh five-second delay after every slide change.
    const timeout = setTimeout(nextSlide, 5000);
    autoPlayRef.current = timeout;

    return () => {
      clearTimeout(timeout);
      autoPlayRef.current = null;
    };
  }, [currentSlide, isAutoPlaying, nextSlide, heroSlides.length]);

  const cakeLoop = useMemo(() => products.length ? Array.from({length: 6}, (_, i) => products[i % Math.min(6, products.length)]) : [], [products]);
  const availableLoop = useMemo(() => available.length ? Array.from({length: Math.max(6, available.length)}, (_, i) => available[i % available.length]) : [], [available]);
  const partyLoop = useMemo(() => productsParty.length ? Array.from({length: 6}, (_, i) => productsParty[i % Math.min(6, productsParty.length)]) : [], [productsParty]);

  const getWorkingImageUrl = (url: string) => {
    if (!url) return PLACEHOLDER_IMAGE;

    if (url.includes('drive.google.com') ||
      url.includes('drive.usercontent.google.com') ||
      url.includes('googleusercontent.com')) {
      return `/api/image?url=${encodeURIComponent(url)}`;
    }

    return url;
  };

  const isProductInCart = (productId: string) => {
    return cart.some((item: { id: string }) => item.id === productId);
  };

  const getProductQuantity = (productId: string) => {
    const item = cart.find((item: { id: string }) => item.id === productId);
    return item ? item.quantity : 0;
  };

  const renderFaqCard = (faq: any, centered = false) => {
    const Icon = faqIcons[faq.icon as keyof typeof faqIcons] ?? HelpCircle;
    return (
                <StaggerItem key={faq.id} className={centered ? "w-full max-w-2xl" : ""}>
                  <div className="bg-white rounded-xl md:rounded-2xl p-4 md:p-6 shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-[#69429a]/30 group">
                    <div className="flex items-start gap-3 md:gap-5">
                      <div className="flex-shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-full bg-[#69429a]/10 flex items-center justify-center text-xl md:text-2xl group-hover:bg-[#69429a] group-hover:text-white transition-all duration-300">
                        <Icon className="w-5 h-5 md:w-6 md:h-6" />
                      </div>
                      <div className="min-w-0 break-words">
                        <h3 className="text-lg md:text-xl font-bold text-gray-800 mb-1 md:mb-2">{faq.title}</h3>
                        <p className="text-sm md:text-base text-gray-600 leading-relaxed">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                </StaggerItem>
    );
  };

  return (
    <>
      <div className="chupaboo-home relative isolate flex flex-col w-full min-w-0 max-w-full overflow-x-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-40 top-[15%] h-[500px] w-[500px] rounded-full bg-[#b68ae8]/20 blur-[120px]" />
          <div className="absolute -right-40 top-[40%] h-[500px] w-[500px] rounded-full bg-[#ffe500]/15 blur-[120px]" />
          <div className="absolute -left-40 top-[70%] h-[500px] w-[500px] rounded-full bg-[#b68ae8]/20 blur-[120px]" />
          {Array.from({ length: 84 }).map((_, i) => (
            <PawPrint key={i} className="absolute text-[#69429a]/[0.14]" style={{
              top: `${2 + Math.floor(i / 7) * 8 + (i % 3) * 0.8}%`,
              left: `${2 + (i % 7) * 15 + (Math.floor(i / 7) % 2) * 3}%`,
              width: 30 + (i % 4) * 10,
              height: 30 + (i % 4) * 10,
              transform: `rotate(${i % 2 === 0 ? -25 : 25}deg)`,
            }} />
          ))}
        </div>
        {/* Floating Cart Button */}
        {getItemCount() > 0 && (
          <button
            onClick={() => setIsCartOpen(true)}
            className="fixed bottom-6 right-6 text-white p-4 rounded-full shadow-lg transition z-50 flex items-center justify-center"
            style={{ backgroundColor: "#69429a" }}
          >
            <ShoppingCart className="h-6 w-6" />
            {getItemCount() > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {getItemCount()}
              </span>
            )}
          </button>
        )}

        {/* Cart Drawer */}
        <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} orderInfo={orderInfo} />

        {/* ========== HERO SLIDER ========== */}
        {heroSlides.length > 0 && (
        <ScrollReveal direction="up" delay={0}>
          <section
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            className="relative overflow-hidden"
          >
            <div className="hero-blend relative w-full h-[280px] sm:h-[380px] md:h-[420px] lg:h-[480px]">
              {heroSlides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className={`absolute inset-0 transition-all duration-700 ease-out ${idx === currentSlide ? "opacity-100 z-10" : "opacity-0 z-0"
                    }`}
                >
                  {slide.ctaLink&&<a href={slide.ctaLink} aria-label={slide.title||"Chupaboo"} tabIndex={idx===currentSlide?0:-1} className={`absolute inset-0 z-30 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#aed137] ${idx===currentSlide?"":"pointer-events-none"}`}/>}
                  <Image
                    src={slide.imageDesktop}
                    alt={slide.title || "Chupaboo banner"}
                    fill
                    className="hidden md:block object-fill object-center"
                    priority={idx === 0}
                    sizes="100vw"
                    quality={90}
                  />
                  <Image
                    src={slide.imageMobile}
                    alt={slide.title || "Chupaboo banner"}
                    fill
                    className="block md:hidden object-fill object-center"
                    priority={idx === 0}
                    sizes="100vw"
                    quality={90}
                  />


                </div>
              ))}
            </div>

            {/* Navigation is needed only when multiple banners are available. */}
            {heroSlides.length > 1 && <>
            <button
              onClick={prevSlide}
              className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-40 bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-full p-1.5 md:p-2 transition-all hover:scale-110"
            >
              <ChevronLeft className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-40 bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-full p-1.5 md:p-2 transition-all hover:scale-110"
            >
              <ChevronRight className="w-4 h-4 md:w-5 md:h-5 text-white" />
            </button>
            </>}
          </section>
        </ScrollReveal>
        )}



        {catalogError && <p role="alert">{catalogError}</p>}
        {/* PRODUCTS SECTION */}
        <section className="bg-transparent py-8 md:py-12 overflow-hidden">
          <div className="container mx-auto px-4">
            <ScrollReveal direction="up">
              <Link href={`/${locale}/cakes`}>
                <div className="text-center mb-8 md:mb-12">
                  <h1 className="text-2xl md:text-3xl lg:text-4xl font-black text-[#69429a] mb-2 md:mb-3">{t('ourCakesLabel')}</h1>
                  <div className="w-20 md:w-24 h-0.5 md:h-1 bg-[#aed137] mx-auto rounded-full" />
                </div>
              </Link>
            </ScrollReveal>

            <div
              className="product-marquee relative overflow-hidden w-full min-w-0 max-w-full"
            >
              <motion.div
                className="product-marquee-track flex gap-4 md:gap-6 will-change-transform"
                style={{
                  width: "fit-content",
                  WebkitBackfaceVisibility: "hidden",
                  backfaceVisibility: "hidden",
                }}
              >
                {[...cakeLoop, ...cakeLoop].map((product, idx) => (
                  <Link
                    key={`${product.id}-${idx}`}
                    href={`/${locale}/product/${product.id}`}
                    className="w-[240px] min-w-[240px] max-w-[240px] md:w-[280px] md:min-w-[280px] md:max-w-[280px] lg:w-[320px] lg:min-w-[320px] lg:max-w-[320px] group block flex-shrink-0"
                  >
                    <div className="relative rounded-xl md:rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-500 bg-white">
                      <div className="relative w-full aspect-square overflow-hidden">
                        <img
                          src={product.image}
                          alt={product.name}

                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                          sizes="(max-width: 768px) 240px, (max-width: 1024px) 280px, 320px"

                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      </div>
                      <div className="p-3 md:p-4 text-center bg-white">
                        <h3 className="font-semibold text-gray-800 text-base md:text-lg group-hover:text-[#69429a] transition-colors">
                          {product.name}
                        </h3>
                      </div>
                    </div>
                  </Link>
                ))}
              </motion.div>
            </div>
          </div>
        </section>

        <ScrollReveal direction="up" delay={0.2}>
          <div className="flex justify-center mt-8 md:mt-12">
            <Link href={`/${locale}/cakes`}>
              <button
                className="
                  group relative px-6 md:px-8 py-2.5 md:py-3
                  rounded-full
                  bg-[#69429a] text-white
                  font-semibold text-base md:text-lg
                  transition-all duration-300 ease-out
                  hover:bg-[#7c4fb3]
                  hover:scale-105 hover:-translate-y-0.5
                  active:scale-95 active:translate-y-0
                  shadow-lg hover:shadow-xl
                  active:shadow-md
                  overflow-hidden
                  cursor-pointer
                  select-none
                  touch-manipulation
                  tap-highlight-transparent
                  focus:outline-none focus:ring-2 focus:ring-purple-300 focus:ring-offset-2
                  z-20 relative
                "
                style={{
                  WebkitTapHighlightColor: 'transparent',
                  touchAction: 'manipulation',
                }}
              >
                <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/20 to-transparent" />
                <span className="relative flex items-center gap-2">
                  <span>{t('seeMoreLabel')}</span>
                  <span className="inline-block transition-transform duration-300 group-hover:translate-x-1 group-active:translate-x-0">
                    →
                  </span>
                </span>
              </button>
            </Link>
          </div>
        </ScrollReveal>

        {/* PARTY SHOP SECTION */}
        <section className="bg-transparent py-12 md:py-20 overflow-hidden">
          <div className="container mx-auto px-4">
            <ScrollReveal direction="up">
              <Link href={`/${locale}/partyshop`}>
                <div className="text-center mb-8 md:mb-12">
                  <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-[#69429a] mb-2 md:mb-3">{t("partyshop")}</h2>
                  <div className="w-20 md:w-24 h-0.5 md:h-1 bg-[#aed137] mx-auto rounded-full" />
                </div>
              </Link>
            </ScrollReveal>

            <div
              className="product-marquee relative overflow-hidden w-full min-w-0 max-w-full"
            >
              <motion.div
                className="product-marquee-track flex gap-4 md:gap-6 will-change-transform"
                style={{
                  width: "fit-content",
                  WebkitBackfaceVisibility: "hidden",
                  backfaceVisibility: "hidden",
                }}
              >
                {[...partyLoop, ...partyLoop].map((product, idx) => {
                  const productId = String(product.id);
                  const inCart = isProductInCart(productId);
                  const cartQuantity = getProductQuantity(productId);
                  const selectedQuantity = quantities[productId] || 1;
                  const productImages = Array.isArray(product.image)
                    ? product.image
                    : [product.image || PLACEHOLDER_IMAGE];

                  const currentImageIndex = currentImage[productId] || 0;
                  const hasError = imageErrors[productId];

                  return (
                    <div
                      key={`${product.id}-${idx}`}
                      className="w-[240px] min-w-[240px] max-w-[240px] md:w-[280px] md:min-w-[280px] md:max-w-[280px] lg:w-[320px] lg:min-w-[320px] lg:max-w-[320px] group flex-shrink-0"
                    >
                      <Link
                        href={`/${locale}/partyshop`}
                        className="group block rounded-xl md:rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-500 bg-white"
                      >
                        <div className="relative w-full aspect-square overflow-hidden">
                          <img
                            src={productImages[currentImageIndex] || PLACEHOLDER_IMAGE}
                            alt={product.name || "Շան ծննդյան տորթ"}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                            sizes="(max-width: 768px) 240px, (max-width: 1024px) 280px, 320px"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = PLACEHOLDER_IMAGE;
                            }}
                          />
                          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center" />

                          {productImages.length > 1 && !hasError && (
                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                              {productImages.map((_: any, index: number) => (
                                <div
                                  key={index}
                                  className={`w-2 h-2 rounded-full transition-colors ${currentImageIndex === index
                                    ? "bg-white"
                                    : "bg-white/50"
                                    }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>

                        {product.name && (
                          <div className="p-3 md:p-4 text-center bg-white">
                            <h3 className="font-semibold text-gray-800 text-base md:text-lg group-hover:text-[#69429a] transition-colors">
                              {product.name}
                            </h3>
                            {product.price && (
                              <p className="text-sm text-gray-500 mt-1">
                                {product.price} AMD
                              </p>
                            )}
                          </div>
                        )}
                      </Link>
                    </div>
                  );
                })}
              </motion.div>
            </div>

            <ScrollReveal direction="up" delay={0.3}>
              <div className="flex justify-center mt-8 md:mt-12">
                <Link href={`/${locale}/partyshop`}>
                  <button className="px-6 md:px-8 py-2.5 md:py-3 rounded-full bg-[#69429a] text-white font-semibold text-base md:text-lg transition-all hover:bg-[#7c4fb3] hover:scale-105 shadow-lg">
                    {t('viewAllProductsLabel')} →
                  </button>
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* ========== AVAILABLE PRODUCTS SECTION ========== */}
        <section className="bg-transparent py-12 md:py-20 overflow-hidden">
          <div className="container mx-auto px-4">
            <ScrollReveal direction="up">
              <Link href={`/${locale}/available`}>
                <div className="text-center mb-8 md:mb-12">
                  <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-[#69429a] mb-2 md:mb-3">
                    {t("available")}
                  </h2>
                  <div className="w-20 md:w-24 h-0.5 md:h-1 bg-[#aed137] mx-auto rounded-full" />
                </div>
              </Link>
            </ScrollReveal>

            <div
              className="product-marquee relative overflow-hidden w-full min-w-0 max-w-full"
            >
              <motion.div
                className="product-marquee-track flex gap-4 md:gap-6 will-change-transform"
                style={{
                  width: "fit-content",
                  WebkitBackfaceVisibility: "hidden",
                  backfaceVisibility: "hidden",
                }}
              >
                {[...availableLoop, ...availableLoop].map((product, idx) => (

                  <Link href={`/${locale}/product/available/${product.id}`}
                    key={`${product.id}-${idx}`}

                    className="w-[240px] min-w-[240px] max-w-[240px] md:w-[280px] md:min-w-[280px] md:max-w-[280px] lg:w-[320px] lg:min-w-[320px] lg:max-w-[320px] group block flex-shrink-0"
                  >
                    <div className="relative rounded-xl md:rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-500 bg-white border border-gray-100">
                      <div className="relative w-full aspect-square overflow-hidden">
                        <img
                          src={product.image || PLACEHOLDER_IMAGE}
                          alt={product.name || "Առկա ապրանք"}

                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                          sizes="(max-width: 768px) 240px, (max-width: 1024px) 280px, 320px"
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                        <div className="absolute top-3 left-3">
                          <span className="inline-flex items-center gap-1 bg-[#aed137] text-white text-xs md:text-sm font-bold px-3 py-1.5 rounded-full shadow-md">
                            ✓ {t("inStock")}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 md:p-4 text-center bg-white">
                        <h3 className="font-semibold text-gray-800 text-base md:text-lg group-hover:text-[#69429a] transition-colors line-clamp-2">
                          {product.name}
                        </h3>

                        {product.price > 0 && (
                          <p className="text-sm md:text-base font-bold text-[#69429a] mt-2">
                            {Number(product.price).toLocaleString()} AMD
                          </p>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </motion.div>
            </div>

            <ScrollReveal direction="up" delay={0.3}>
              <div className="flex justify-center mt-8 md:mt-12">
                <Link href={`/${locale}/available`}>
                  <button
                    className="px-6 md:px-8 py-2.5 md:py-3 rounded-full bg-[#69429a] text-white font-semibold text-base md:text-lg transition-all hover:bg-[#7c4fb3] hover:scale-105 shadow-lg"
                  >
                    {t("viewAllProductsLabel")} →
                  </button>
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section className="py-12 md:py-20 bg-transparent">
          <div className="container mx-auto px-4">
            <ScrollReveal direction="up">
              <div className="text-center mb-8 md:mb-12">
                <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-[#69429a]">{t('faqLabel')}</h2>
                <div className="w-20 md:w-24 h-0.5 md:h-1 bg-[#aed137] mx-auto mt-3 md:mt-4 rounded-full" />
              </div>
            </ScrollReveal>

            <StaggerContainer className="flex flex-col gap-5 md:gap-8 max-w-5xl mx-auto">
              {faqError && <p role="alert">{faqError}</p>}
              {Array.from({ length: Math.ceil(faqs.length / 5) }, (_, groupIndex) => {
                const group = faqs.slice(groupIndex * 5, groupIndex * 5 + 5);
                return (
                  <div key={groupIndex} className="flex flex-col gap-5 md:gap-8">
                    <div className="grid md:grid-cols-2 gap-5 md:gap-8">
                      {group.slice(0, 2).map((faq) => renderFaqCard(faq))}
                    </div>
                    {group[2] && <div className="flex justify-center">{renderFaqCard(group[2], true)}</div>}
                    {group.length > 3 && <div className="grid md:grid-cols-2 gap-5 md:gap-8">
                      {group.slice(3, 5).map((faq) => renderFaqCard(faq))}
                    </div>}
                  </div>
                );
              })}
            </StaggerContainer>

            <ScrollReveal direction="up" delay={0.4}>
              <div className="text-center mt-8 md:mt-12">
                <p className="text-sm md:text-base text-gray-500">
                  {t('stillHaveQuestions')}
                  <a href={`/${locale}/contact`} className="text-[#69429a] font-semibold hover:underline ml-1">
                    {t('contactUs')}
                  </a>
                </p>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* FEATURES SECTION */}
        <section className="bg-transparent py-12 md:py-20">
          <div className="container mx-auto px-4">
            <StaggerContainer className="grid gap-5 md:gap-8 grid-cols-1 md:grid-cols-3">
              {features.map((feature, index) => (
                <StaggerItem key={index}>
                  <div className="group flex flex-col items-center gap-3 md:gap-5 rounded-xl md:rounded-2xl bg-gray-50 p-6 md:p-8 text-center shadow-md hover:shadow-xl transition-all duration-500 hover:-translate-y-2">
                    <div className="flex h-14 w-14 md:h-16 md:w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#69429a] to-[#8b5fcf] shadow-lg group-hover:scale-110 transition-transform duration-300">
                      <feature.icon className="h-7 w-7 md:h-8 md:w-8 text-white" />
                    </div>
                    <h3 className="text-lg md:text-xl font-bold text-gray-800">{feature.title}</h3>
                    <p className="text-sm md:text-base text-gray-600 leading-relaxed">{feature.description}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>
      </div>

      {/* AD SLIDER - using sessionStorage */}
      {isAdVisible && currentAd && !isAdClosedInSession && (
        <div
          key={currentAd.id}
          className={`fixed bottom-0 left-0 right-0 z-50 transition-all duration-500 ease-in-out`}
          style={{
            transform: isClosing ? "translateY(100%)" : "translateY(0)",
            opacity: isClosing ? 0 : 1,
          }}
        >
          <div className="mx-auto max-w-6xl px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-5 sm:pb-5">
            <div
              className={`relative rounded-[24px] border border-white/20 overflow-hidden shadow-[0_12px_45px_rgba(45,22,72,0.24)] bg-gradient-to-r ${currentAd.bgColor}`}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseAd();
                }}
                className="absolute top-2 right-2 z-20 rounded-full bg-black/20 p-2 transition-colors hover:bg-black/40 focus-visible:ring-2 focus-visible:ring-white"
                aria-label="Close ad"
              >
                <X className="h-3 w-3 md:h-4 md:w-4 text-white" />
              </button>
              <div className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-x-3 gap-y-3 p-3 sm:flex sm:gap-4 sm:p-5 sm:pr-14">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm sm:h-20 sm:w-24 sm:rounded-2xl">
                  {currentAd.logo ? <img src={currentAd.logo} alt="PetTaxi" width={96} height={80} className="h-full w-full object-contain" /> : <span className="text-3xl">{currentAd.icon}</span>}
                </div>
                <div className="min-w-0 flex-1 pr-8 text-left sm:pr-0">
                  <p className="break-words text-white text-sm font-bold leading-snug sm:text-base">{currentAd.title}</p>
                  <p className="mt-1 text-xs leading-snug text-white/85 sm:text-sm sm:leading-relaxed">{currentAd.description}</p>
                </div>
                <button
                  onClick={() => window.open(currentAd.ctaLink, "_blank", "noopener,noreferrer")}
                  className="col-span-2 w-full rounded-xl bg-white px-4 py-2.5 text-sm font-bold whitespace-nowrap text-[#69429a] shadow-sm transition-colors hover:bg-purple-50 focus-visible:ring-2 focus-visible:ring-white sm:ml-auto sm:w-auto sm:shrink-0 sm:rounded-2xl sm:px-5 sm:py-3"
                >
                  {currentAd.ctaText}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .chupaboo-home {
          background:
            radial-gradient(ellipse at 0% 20%, rgba(154,105,207,.30), transparent 40%),
            radial-gradient(ellipse at 100% 45%, rgba(255,229,0,.18), transparent 35%),
            linear-gradient(180deg, #eee1fa 0%, #e4d2f3 25%, #fff2cf 50%, #e9d9f7 75%, #eee1fa 100%);
        }

        /* Fade the actual banner into the shared page background.
           Works for every slide, including white/snow backgrounds. */
        .hero-blend {
          -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 calc(100% - 76px), rgba(0,0,0,.82) calc(100% - 48px), transparent 100%);
          mask-image: linear-gradient(to bottom, #000 0%, #000 calc(100% - 76px), rgba(0,0,0,.82) calc(100% - 48px), transparent 100%);
        }
        @media (max-width: 767px) {
          .hero-blend {
            -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 calc(100% - 36px), transparent 100%);
            mask-image: linear-gradient(to bottom, #000 0%, #000 calc(100% - 36px), transparent 100%);
          }
        }

        .product-marquee-track {
          --marquee-gap: 16px;
          animation: product-marquee-scroll 30s linear infinite;
        }
        .product-marquee:hover .product-marquee-track,
        .product-marquee:focus-within .product-marquee-track {
          animation-play-state: paused;
        }
        @media (min-width: 768px) {
          .product-marquee-track { --marquee-gap: 24px; }
        }
        @keyframes product-marquee-scroll {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(calc(-50% - var(--marquee-gap) / 2), 0, 0); }
        }

        @media (prefers-reduced-motion: reduce) {
          .product-marquee-track { animation: none; }
          .product-marquee { overflow-x: auto; }

        }

        @keyframes scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .carousel-track {
          animation: scroll 20s linear infinite;
        }
      `}</style>
    </>
  );
}