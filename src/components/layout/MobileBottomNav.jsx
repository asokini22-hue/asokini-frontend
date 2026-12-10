"use client";
import LiveSearchBar from "@/components/shared/LiveSearchBar";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, Store, PhoneCall, X } from "lucide-react";
import CartIllustration from "@/components/shared/CartIllustration";
import FloatingChatButtons from "@/components/shared/FloatingChatButtons";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { useCartStore } from "@/store/useCartStore";
import { toBanglaDigits } from "@/lib/utils";

export default function MobileBottomNav({ settings }) {
  const pathname = usePathname();
  const { t, language } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const openCart = useCartStore((state) => state.openCart);
  const totalItems = useCartStore((state) => state.getTotalItems());

  useEffect(() => {
    setMounted(true);
  }, []);

  // নতুন পেজে গেলে সার্চ মোডাল অটো বন্ধ হবে
  useEffect(() => {
    setSearchOpen(false);
  }, [pathname]);

  // সার্চ মোডাল খোলা থাকলে Esc চাপলে বন্ধ ও ব্যাকগ্রাউন্ড স্ক্রল লক
  useEffect(() => {
    if (!searchOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchOpen]);

  // অ্যাডমিন, চেকআউট ও ফোকাসড ল্যান্ডিং পেজে বটম নেভ লুকানো থাকবে
  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/checkout") ||
    pathname?.startsWith("/p/")
  ) {
    return null;
  }

  const phone = settings?.phone || "01339909035";
  const isHome = pathname === "/";
  const isShop = pathname?.startsWith("/products");

  const itemBase =
    "flex min-h-11 flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold leading-3 transition-all active:scale-90 select-none cursor-pointer";

  return (
    <>
      {/* মোবাইল লাইভ সার্চ ওভারলে */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-start justify-center pt-16 px-3 md:hidden"
          onClick={() => setSearchOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t("পণ্য খুঁজুন", "Search products")}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-2xl p-4 shadow-2xl border border-gray-100 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-gray-900 text-sm">
                {t("পছন্দের পণ্য খুঁজুন", "Search products")}
              </span>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label={t("বন্ধ করুন", "Close")}
                className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <LiveSearchBar />
          </div>
        </div>
      )}

      {/* ফিক্সড অ্যাপ-স্টাইল বটম নেভিগেশন */}
      <nav
        aria-label={t("মোবাইল নেভিগেশন", "Mobile navigation")}
        className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-lg border-t border-gray-200/90 shadow-[0_-2px_8px_rgba(0,0,0,0.04)] pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-5 items-center h-14 px-1">
          {/* ১. হোম */}
          <Link
            href="/"
            className={`${itemBase} ${
              isHome ? "text-orange-600" : "text-gray-500"
            }`}
          >
            <span
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                isHome ? "bg-orange-50" : ""
              }`}
            >
              <Home className="size-4.5" />
            </span>
            <span>{t("হোম", "Home")}</span>
          </Link>

          {/* ২. খুঁজুন */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className={`${itemBase} ${
              searchOpen ? "text-orange-600" : "text-gray-500"
            }`}
          >
            <span
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                searchOpen ? "bg-orange-50" : ""
              }`}
            >
              <Search className="size-4.5" />
            </span>
            <span>{t("খুঁজুন", "Search")}</span>
          </button>

          {/* ৩. কার্ট (হাইলাইটেড সেন্টার বাটন) */}
          <button
            type="button"
            onClick={openCart}
            aria-label={t("শপিং কার্ট", "Shopping cart")}
            className="relative -mt-2 flex min-h-11 flex-col items-center justify-center gap-0.5 active:scale-90 transition-transform select-none cursor-pointer"
          >
            <span className="relative flex size-10 items-center justify-center rounded-xl bg-gradient-to-tr from-orange-600 to-orange-500 text-white shadow-[0_2px_6px_rgba(249,115,22,0.2)] ring-2 ring-white">
              <CartIllustration className="size-7" />
              {mounted && totalItems > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border-2 border-white bg-slate-900 px-0.5 text-[9px] font-extrabold leading-none text-white">
                  {language === "en" ? totalItems : toBanglaDigits(totalItems)}
                </span>
              )}
            </span>
            <span className="text-[10px] font-bold leading-3 text-orange-600">{t("কার্ট", "Cart")}</span>
          </button>

          {/* ৪. শপ */}
          <Link
            href="/products"
            className={`${itemBase} ${
              isShop ? "text-orange-600" : "text-gray-500"
            }`}
          >
            <span
              className={`px-2.5 py-0.5 rounded-full transition-colors ${
                isShop ? "bg-orange-50" : ""
              }`}
            >
              <Store className="size-4.5" />
            </span>
            <span>{t("শপ", "Shop")}</span>
          </Link>

          <FloatingChatButtons
            settings={settings}
            placement="mobile-nav"
            fallback={
              <a href={`tel:${phone}`} className={`${itemBase} text-emerald-600`}>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5">
                  <PhoneCall className="size-4.5" />
                </span>
                <span>{t("কল করুন", "Call")}</span>
              </a>
            }
          />
        </div>
      </nav>
    </>
  );
}
