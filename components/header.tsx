"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/language-provider";
import { LanguageSwitcher } from "@/components/language-switcher";
import Image from "next/image";
import Logo from "@/public/logo.svg";
import { usePathname } from "next/navigation";

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { t, language } = useLanguage();
  const pathname = usePathname();

  const navItems = [
    { href: `/${language}`, label: t("home") },
    { href: `/${language}/cakes`, label: t("cakes") },
    { href: `/${language}/available`, label: t("available") },
    { href: `/${language}/partyshop`, label: t("partyshop") },
    { href: `/${language}/gift-cards`, label: ({hy:"Նվեր քարտ",en:"Gift cards",ru:"Подарочные карты",pl:"Karty podarunkowe"})[language] },
    // Temporarily hidden until the holiday box is ready.
    //{ href: `/${language}/holiday-box`, label: ({hy:"Ամանորյա բոքս",en:"Holiday box",ru:"Новогодний бокс",pl:"Świąteczny box"})[language] },
    { href: `/${language}/about`, label: t("about") },
    { href: `/${language}/contact`, label: t("contact") },

  ];

  const isActive = (href: string) => pathname === href;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href={`/${language}`} className="flex items-center gap-2">
          <Image src={Logo} alt="Chupaboo" width={230} priority />
        </Link>

        <nav className="hidden items-center gap-4 xl:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`relative pb-1 text-sm font-medium transition-colors ${isActive(item.href)
                  ? "text-[#69429a]"
                  : "text-foreground/80 hover:text-primary"
                }`}
            >
              {item.label}
              <span
                className={`absolute left-0 -bottom-0.5 h-[2px] w-full rounded-full transition-all duration-300 ${isActive(item.href)
                    ? "bg-[#69429a] opacity-100"
                    : "bg-transparent opacity-0"
                  }`}
              />
            </Link>
          ))}
          <LanguageSwitcher />
          <Link href={`/${language}/cart`} className="relative">
            <Button variant="ghost" size="icon" className="relative">
              {/* <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#69429a] text-[10px] font-bold text-white">
                  {totalItems > 9 ? "9+" : totalItems}
                </span>
              )} */}
            </Button>
          </Link>
        </nav>

        <div className="flex items-center gap-2 xl:hidden">
          <LanguageSwitcher />
          <Link href={`/${language}/cart`} className="relative">
            <Button variant="ghost" size="icon" className="relative">
              {/* <ShoppingCart className="h-5 w-5" /> */}
              {/* {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#69429a] text-[10px] font-bold text-white">
                  {totalItems > 9 ? "9+" : totalItems}
                </span>
              )} */}
            </Button>
          </Link>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="border-t border-border bg-background xl:hidden">
          <nav className="container mx-auto flex flex-col gap-2 px-4 py-4">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsMenuOpen(false)}
                className={`relative rounded-lg px-4 py-2 text-sm font-medium transition-colors ${isActive(item.href)
                    ? "bg-muted text-[#69429a]"
                    : "text-foreground/80 hover:bg-muted hover:text-primary"
                  }`}
              >
                {item.label}
                {isActive(item.href) && (
                  <span className="absolute bottom-1 left-4 right-4 h-[2px] rounded-full bg-[#69429a]" />
                )}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}