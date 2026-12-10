
"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

import {
  Phone,
  PackageSearch,
  LayoutGrid,
  X,
} from "lucide-react";

import LiveSearchBar from "../shared/LiveSearchBar";
import CartIllustration from "../shared/CartIllustration";
import StoreMenu from "./StoreMenu";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { useCartStore } from "@/store/useCartStore";
import { toBanglaDigits } from "@/lib/utils";

export default function Navbar({ settings }) {
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const menuRef = useRef(null);
  const menuButtonRef = useRef(null);
  const pathname = usePathname();

  const { t, language } = useLanguage();

  const openCart = useCartStore((state) => state.openCart);
  const totalItems = useCartStore((state) =>
    state.getTotalItems()
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Route পরিবর্তন হলে মেনু বন্ধ হবে
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Outside click এবং Escape support
  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener(
      "pointerdown",
      handleClickOutside
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleClickOutside
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [menuOpen]);

  const siteName = settings?.siteName || "asokini.com";
  const phone = settings?.phone || "01339909035";
  const trackOrderLabel = t("অর্ডার ট্র্যাক", "Track order");

  const desktopBtnClass =
    "items-center justify-center gap-2 h-10 px-3 " +
    "rounded-xl border border-gray-200 bg-white " +
    "text-sm font-medium text-gray-700 " +
    "hover:bg-orange-50 hover:text-orange-600 " +
    "hover:border-orange-200 transition-colors " +
    "whitespace-nowrap shrink-0";

  const iconBtnClass =
    "inline-flex items-center justify-center " +
    "size-10 sm:size-11 rounded-xl shrink-0 " +
    "transition-all duration-200 cursor-pointer " +
    "active:scale-95 focus-visible:outline-2 " +
    "focus-visible:outline-orange-500";

  return (
    <header
      className="
        sticky top-0 z-40 w-full
        bg-white/95 backdrop-blur-xl
        border-b border-gray-100
        shadow-[0_2px_12px_rgba(0,0,0,0.04)]
      "
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-4 lg:px-6">

        {/* Main Navbar */}
        <div
          className="
            flex h-15 sm:h-17
            items-center justify-between
            gap-2 sm:gap-3 lg:gap-4
          "
        >

          {/* Brand Logo */}
          <Link
            href="/"
            aria-label={siteName}
            className="flex min-w-0 shrink items-center"
          >
            <Image
              src={settings?.logoUrl || "/Asokini.png"}
              alt={siteName}
              width={320}
              height={80}
              priority
              sizes="(max-width: 639px) 128px, 160px"
              className="
                block w-32 sm:w-40
                max-w-full h-auto
                max-h-9 sm:max-h-11
                object-contain object-left
              "
            />
          </Link>

          {/* Desktop Search */}
          <div
            className="
              hidden md:block
              flex-1 min-w-0 max-w-lg
            "
          >
            <LiveSearchBar className="w-full" />
          </div>

          {/* Right Actions */}
          <div
            className="
              flex items-center shrink-0
              gap-1.5 sm:gap-2
            "
          >

            {/* All Products */}
            <Link
              href="/products"
              className={`hidden xl:inline-flex ${desktopBtnClass}`}
            >
              <LayoutGrid className="size-4 text-orange-500" />
              {t("সব পণ্য", "All products")}
            </Link>

            {/* Track Order */}
            <Link
              href="/track-order"
              className={`hidden lg:inline-flex ${desktopBtnClass}`}
            >
              <PackageSearch className="size-4 text-orange-500" />
              {trackOrderLabel}
            </Link>

            {/* Desktop Phone */}
            {phone && (
              <a
                href={`tel:${phone}`}
                className={`hidden 2xl:inline-flex ${desktopBtnClass}`}
              >
                <Phone className="size-4 text-orange-600" />
                <span>{phone}</span>
              </a>
            )}

            {/* Mobile & Tablet Phone */}
            {phone && (
              <a
                href={`tel:${phone}`}
                aria-label={`${t("কল করুন", "Call")} ${phone}`}
                className={`
                  ${iconBtnClass}
                  2xl:hidden
                  bg-orange-50 text-orange-600
                  hover:bg-orange-100
                `}
              >
                <Phone
                  className="size-4.5 sm:size-5"
                  strokeWidth={2}
                />
              </a>
            )}

            <Link
              href="/track-order"
              onClick={() => setMenuOpen(false)}
              aria-label={trackOrderLabel}
              aria-current={pathname === "/track-order" ? "page" : undefined}
              className={`${iconBtnClass} flex-col gap-0.5 bg-orange-50 text-orange-700 hover:bg-orange-100 aria-[current=page]:bg-orange-100 md:hidden`}
            >
              <PackageSearch aria-hidden="true" className="size-4.5 sm:size-5" />
              <span className="text-[10px] font-semibold leading-none">
                {t("ট্র্যাক", "Track")}
              </span>
            </Link>

            {/* Shopping Cart */}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openCart();
              }}
              aria-label={t("শপিং কার্ট", "Shopping cart")}
              className={`
                ${iconBtnClass}
                relative gap-2 max-md:hidden
                bg-orange-50
                text-orange-600
                hover:bg-orange-100
                sm:w-auto sm:px-3
              `}
            >
              <CartIllustration className="size-6 sm:size-7" />

              <span className="hidden xl:inline text-sm font-semibold">
                {t("কার্ট", "Cart")}
              </span>

              {mounted && totalItems > 0 && (
                <span
                  className="
                    absolute -top-1 -right-1
                    flex items-center justify-center
                    min-w-5 h-5 px-1
                    rounded-full
                    bg-orange-600 text-white
                    text-[10px] font-bold
                    ring-2 ring-white
                  "
                >
                  {language === "en"
                    ? totalItems
                    : toBanglaDigits(totalItems)}
                </span>
              )}
            </button>

            <div className="shrink-0 md:relative" ref={menuRef}>

              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={
                  menuOpen
                    ? t("মেনু বন্ধ করুন", "Close menu")
                    : t("মেনু খুলুন", "Open menu")
                }
                aria-expanded={menuOpen}
                aria-controls="navbar-dropdown"
                className={`
                  ${iconBtnClass}
                  ${
                    menuOpen
                      ? "bg-orange-100 text-orange-900 ring-1 ring-orange-200"
                      : "bg-linear-to-br from-orange-500 to-orange-700 text-white shadow-[0_3px_9px_#ea580c45] hover:from-orange-600"
                  }
                `}
              >

                {menuOpen ? (
                  <X aria-hidden="true" className="size-5" />
                ) : (
                  <span aria-hidden="true" className="grid size-5 grid-cols-2 grid-rows-2 gap-0.5 p-px">
                    <span className="rounded-[2.5px] bg-current" />
                    <span className="scale-[.78] rotate-45 rounded-[2px] border-[1.5px] border-current" />
                    <span className="rounded-[2.5px] bg-current/70" />
                    <span className="rounded-[2.5px] bg-current" />
                  </span>
                )}
              </button>

              {menuOpen && <StoreMenu pathname={pathname} onClose={() => setMenuOpen(false)} />}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
