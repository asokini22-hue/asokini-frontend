"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import CartIllustration from "@/components/shared/CartIllustration";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { useCartStore } from "@/store/useCartStore";
import { usePricedItems } from "@/hooks/useCampaign";
import { toBanglaDigits } from "@/lib/utils";

export default function CartDrawer() {
  const { t, language } = useLanguage();

  const isOpen = useCartStore((state) => state.isOpen);
  const closeCart = useCartStore((state) => state.closeCart);
  const cart = useCartStore((state) => state.items);
  const { orderItems: items } = usePricedItems(cart, isOpen);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const getTotalItems = useCartStore((state) => state.getTotalItems);

  // কার্ট খোলা থাকলে ব্যাকগ্রাউন্ড স্ক্রল বন্ধ রাখা এবং Esc চাপলে বন্ধ করা
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") closeCart();
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeCart]);

  if (!isOpen || typeof document === "undefined") return null;

  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);
  const totalItems = getTotalItems();
  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-stretch sm:justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t("শপিং কার্ট", "Shopping cart")}
    >
      {/* ব্যাকড্রপ ওভারলে */}
      <div
        onClick={closeCart}
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px] transition-opacity"
        aria-hidden="true"
      />

      {/* মোবাইলে Bottom Sheet, ডেস্কটপে Right Drawer */}
      <aside className="relative z-10 w-screen h-[88dvh] max-h-[88dvh] sm:w-full sm:max-w-[420px] sm:h-dvh sm:max-h-none bg-white rounded-t-3xl sm:rounded-none shadow-2xl flex flex-col overflow-hidden">
        {/* মোবাইলের ড্র্যাগ হ্যান্ডেল */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0 bg-white">
          <span className="w-11 h-1.5 rounded-full bg-gray-300" />
        </div>

        {/* ১. হেডার */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-gray-100 bg-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
              <CartIllustration className="w-8 h-7" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-gray-900 leading-tight truncate">
                {t("শপিং কার্ট", "Shopping cart")}{" "}
                <span className="text-orange-600">
                  ({formatDigits(totalItems)})
                </span>
              </h2>
              <p className="text-[11px] text-gray-500">
                {t("সহজ ক্যাশ অন ডেলিভারি চেকআউট", "Easy cash-on-delivery checkout")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeCart}
            aria-label={t("কার্ট বন্ধ করুন", "Close cart")}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ২. COD ট্রাস্ট ব্যাজ */}
        {items.length > 0 && (
          <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-100 flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-semibold text-emerald-700 shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {t(
                "১০০% ক্যাশ অন ডেলিভারি • পণ্য হাতে পেয়ে টাকা দিন",
                "100% cash on delivery • Pay after receiving your order"
              )}
            </span>
          </div>
        )}

        {/* ৩. স্ক্রলেবল কার্ট আইটেম লিস্ট */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 bg-gray-50/70">
          {items.length === 0 ? (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center py-10 px-4">
              <div className="w-28 h-24 sm:w-32 sm:h-28 flex items-center justify-center mb-4">
                <CartIllustration className="w-full h-full" />
              </div>
              <p className="text-gray-900 font-bold text-base mb-1">
                {t("আপনার কার্টটি এখন খালি", "Your cart is empty")}
              </p>
              <p className="text-xs sm:text-sm text-gray-500 mb-6 max-w-xs">
                {t(
                  "পছন্দের পণ্যগুলো কার্টে যোগ করে সহজেই ক্যাশ অন ডেলিভারিতে অর্ডার করুন।",
                  "Add your favorite products to the cart and place a cash-on-delivery order."
                )}
              </p>
              <Link
                href="/products"
                onClick={closeCart}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold rounded-xl transition-colors"
              >
                <span>{t("কেনাকাটা শুরু করুন", "Start shopping")}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {items.map((item) => {
                const key = `${item.productId}__${item.variantId || "base"}`;
                return (
                  <li
                    key={key}
                    className="flex gap-3 p-2.5 sm:p-3 rounded-2xl border border-gray-100 bg-white shadow-2xs"
                  >
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={closeCart}
                      className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-gray-100 border border-gray-100 shrink-0"
                    >
                      <Image
                        src={item.image || "/placeholder.png"}
                        alt={item.name}
                        fill
                        sizes="(max-width: 640px) 64px, 80px"
                        className="object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/products/${item.slug}`}
                            onClick={closeCart}
                            className="text-xs sm:text-sm font-bold text-gray-900 hover:text-orange-600 line-clamp-2 leading-snug"
                          >
                            {item.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.variantId)}
                            aria-label={t("পণ্য বাদ দিন", "Remove product")}
                            className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-1 -mt-0.5 -mr-1 rounded-lg transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {item.variantName && (
                          <span className="inline-block mt-1 text-[11px] px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 font-medium">
                            {item.variantName}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm sm:text-base font-extrabold text-orange-600">
                          ৳{formatDigits(item.price * item.quantity)}
                        </span>

                        <div className="inline-flex items-center h-8 rounded-full border border-gray-200 bg-gray-50 px-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              item.quantity <= 1
                                ? removeItem(item.productId, item.variantId)
                                : updateQuantity(
                                    item.productId,
                                    item.variantId,
                                    item.quantity - 1
                                  )
                            }
                            aria-label={t("পরিমাণ কমান", "Decrease quantity")}
                            className="w-7 h-7 flex items-center justify-center text-gray-600 hover:bg-white hover:text-orange-600 rounded-full transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-7 text-center text-xs sm:text-sm font-bold text-gray-900 select-none">
                            {formatDigits(item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.variantId,
                                item.quantity + 1
                              )
                            }
                            aria-label={t("পরিমাণ বাড়ান", "Increase quantity")}
                            className="w-7 h-7 flex items-center justify-center text-gray-600 hover:bg-white hover:text-orange-600 rounded-full transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* ৪. স্টিকি ফুটার (সবসময় মোবাইলের নিচে ফিক্সড থাকবে) */}
        {items.length > 0 && (
          <div className="shrink-0 border-t border-gray-100 bg-white px-4 sm:px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.06)] space-y-3">
            <div className="space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-600">
                  {t("মোট", "Subtotal")} ({formatDigits(totalItems)}{" "}
                  {t("টি পণ্য", "items")})
                </span>
                <span className="text-lg sm:text-xl font-extrabold text-orange-600">
                  ৳{formatDigits(subtotal)}
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                {t(
                  "ডেলিভারি চার্জ পরবর্তী ধাপে যুক্ত হবে",
                  "Delivery charge will be added at checkout"
                )}
              </p>
            </div>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="w-full h-12 px-4 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 active:scale-[0.99] text-white font-bold text-sm sm:text-base rounded-2xl flex items-center justify-center gap-2 transition-all shadow-md shadow-orange-500/25"
            >
              <span>{t("অর্ডার কনফার্ম করুন", "Confirm order")}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
}
