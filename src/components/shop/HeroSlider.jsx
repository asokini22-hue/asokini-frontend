"use client";

import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Package,
  ShoppingCart,
} from "lucide-react";
import { optimizeCloudinaryUrl, toBanglaDigits } from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { useCartStore } from "@/store/useCartStore";
import { useCampaignTime } from "@/hooks/useCampaign";
import { campaignProduct } from "@/lib/campaignPricing.cjs";

const OFFER_INTERVAL = 6000;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const offerControlClass =
  "grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-orange-800 hover:bg-orange-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange-600 lg:size-11";

function subscribeToReducedMotion(onChange) {
  const mediaQuery = window.matchMedia(REDUCED_MOTION);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

const getReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
const getServerReducedMotion = () => true;

function getProductPricing(product) {
  if (!product) return null;

  if (product.variants && product.variants.length > 0) {
    const sorted = [...product.variants].sort(
      (a, b) => (a.salePrice ?? a.price) - (b.salePrice ?? b.price)
    );
    const variant = product.allowPreorder
      ? sorted[0]
      : sorted.find((item) => item.stock > 0) || sorted[0];
    const regular = variant.price;
    const current = variant.salePrice ?? regular;
    const discountPercent =
      current < regular ? Math.round(((regular - current) / regular) * 100) : 0;
    const savings = Math.max(0, regular - current);
    return { regular, current, discountPercent, savings, variant };
  }

  const regular = product.basePrice || 0;
  const current =
    product.salePrice && product.salePrice < regular
      ? product.salePrice
      : regular;
  const discountPercent =
    current < regular ? Math.round(((regular - current) / regular) * 100) : 0;
  const savings = Math.max(0, regular - current);

  return { regular, current, discountPercent, savings };
}

export default function HeroSlider({
  banners = [],
  discountProduct = null,
  discountProducts = [],
}) {
  const { t, language } = useLanguage();
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotion,
    getServerReducedMotion
  );
  const bannerCount = banners?.length ?? 0;
  const bannerIdx = bannerCount ? current % bannerCount : 0;

  // টপ ৫টি সর্বোচ্চ ডিসকাউন্ট প্রোডাক্ট বাছাই ও সর্ট করা
  const now = useCampaignTime(discountProducts.length ? discountProducts : [discountProduct]);
  const offerSlides = useMemo(() => {
    const source =
      Array.isArray(discountProducts) && discountProducts.length > 0
        ? discountProducts
        : discountProduct
        ? [discountProduct]
        : [];

    const withPricing = source
      .map(product => now === null ? product : campaignProduct(product, now))
      .map((product) => ({
        product,
        pricing: getProductPricing(product),
      }))
      .filter((item) => item.pricing);

    // সর্বোচ্চ ডিসকাউন্ট অনুযায়ী সাজিয়ে সেরা ৫টি নেওয়া
    const offers = withPricing
      .sort((a, b) => b.pricing.discountPercent - a.pricing.discountPercent)
      .slice(0, 5);

    const slides = [];
    for (let index = 0; index < offers.length; index += 2) {
      const slide = offers.slice(index, index + 2);
      if (index > 0 && slide.length === 1) slide.push(offers[0]);
      slides.push(slide);
    }
    return slides;
  }, [discountProducts, discountProduct, now]);

  const [offerIdx, setOfferIdx] = useState(0);
  const [offerTouched, setOfferTouched] = useState(false);
  const touchStart = useRef(null);

  const formatNum = (val) =>
    language === "en" ? String(val) : toBanglaDigits(val);

  const addOfferToCart = (product, pricing, image) => {
    if (pricing.variant) {
      router.push(product.landingEnabled ? `/p/${product.slug}#landing-order-form` : `/products/${product.slug}`);
      return;
    }

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image,
      price: pricing.current,
      quantity: 1,
    });
  };

  // মেইন ব্যানার অটো স্লাইড (৪.৫ সেকেন্ড)
  useEffect(() => {
    if (bannerCount <= 1 || isPaused || reducedMotion) return;
    const timer = setTimeout(() => {
      setCurrent((prev) => (prev + 1) % bannerCount);
    }, 4500);
    return () => clearTimeout(timer);
  }, [bannerCount, current, isPaused, reducedMotion]);

  useEffect(() => {
    if (offerSlides.length <= 1 || reducedMotion || offerTouched) return;
    const timer = setTimeout(() => {
      setOfferIdx((prev) => (prev + 1) % offerSlides.length);
    }, OFFER_INTERVAL);
    return () => clearTimeout(timer);
  }, [offerSlides.length, reducedMotion, offerTouched, offerIdx]);

  // অফার অ্যারে ছোট হলে ইনডেক্স রিসেট
  const safeOfferIdx =
    offerSlides.length > 0 ? offerIdx % offerSlides.length : 0;
  const activeOffers = offerSlides[safeOfferIdx];

  const activeBanner = banners?.[bannerIdx];

  const moveOffer = (step) => {
    setOfferIdx((index) =>
      (index + step + offerSlides.length) % offerSlides.length
    );
  };

  const handleOfferTouchStart = ({ touches }) => {
    if (offerSlides.length <= 1 || touches.length !== 1) return;
    touchStart.current = { x: touches[0].clientX, y: touches[0].clientY };
    setOfferTouched(true);
  };

  const cancelOfferTouch = () => {
    touchStart.current = null;
    setOfferTouched(false);
  };

  const handleOfferTouchEnd = ({ changedTouches }) => {
    const start = touchStart.current;
    cancelOfferTouch();
    if (!start || offerSlides.length <= 1) return;

    const dx = start.x - changedTouches[0].clientX;
    const dy = start.y - changedTouches[0].clientY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      moveOffer(dx > 0 ? 1 : -1);
    }
  };

  const renderBannerImage = () => (
    <Image
      src={optimizeCloudinaryUrl(activeBanner.imageUrl, 1200)}
      alt={activeBanner.title || t("asokini.com ব্যানার", "asokini.com banner")}
      width={1200}
      height={546}
      fetchPriority={current === 0 ? "high" : undefined}
      loading={current === 0 ? "eager" : undefined}
      sizes={
        activeOffers
          ? "(min-width: 1280px) 816px, (min-width: 1024px) 66vw, 100vw"
          : "(min-width: 1280px) 1232px, 100vw"
      }
      className="block aspect-[1200/546] h-auto w-full object-contain"
    />
  );

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-4 pb-2">
      <style>{`
        @keyframes offerFade {
          from { opacity: 0.65; }
          to { opacity: 1; }
        }
      `}</style>

      <div className="grid grid-cols-1 gap-2.5 sm:gap-4 lg:grid-cols-12">
        {/* ==================== বাম পাশ: হিরো ব্যানার (৮ কলাম) ==================== */}
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          className={`relative group overflow-hidden rounded-2xl border border-orange-100/80 bg-orange-50/60 shadow-xs ${
            activeOffers ? "lg:col-span-8" : "lg:col-span-12"
          }`}
        >
          {!activeBanner ? (
            <div className="w-full min-h-[190px] lg:h-full bg-gradient-to-r from-orange-600 to-amber-500 text-white p-5 sm:p-10 flex flex-col justify-center">
              <span className="inline-block w-fit bg-white/20 text-xs font-semibold px-3 py-1 rounded-full mb-2.5">
                {t("১০০% ক্যাশ অন ডেলিভারি", "100% cash on delivery")}
              </span>
              <h1 className="text-xl sm:text-3xl font-bold leading-tight mb-2">
                {t(
                  "সেরা মানের পণ্য এখন ঘরে বসেই অর্ডার করুন",
                  "Order quality products from the comfort of your home"
                )}
              </h1>
              <p className="text-xs sm:text-sm text-orange-50 mb-4 max-w-md">
                {t(
                  "সারা বাংলাদেশে দ্রুত হোম ডেলিভারি। পণ্য হাতে পেয়ে যাচাই করে টাকা পরিশোধ করুন।",
                  "Fast home delivery across Bangladesh. Pay after receiving and checking your order."
                )}
              </p>
              <Link
                href="/products"
                className="inline-flex w-fit items-center gap-2 bg-white text-orange-600 hover:bg-orange-50 font-bold px-4 py-2 sm:px-5 sm:py-2.5 rounded-xl text-xs sm:text-sm transition-colors shadow-xs"
              >
                {t("শপিং শুরু করুন", "Start shopping")} →
              </Link>
            </div>
          ) : (
            <>
              {activeBanner.linkUrl ? (
                <Link
                  href={activeBanner.linkUrl}
                  className="block w-full"
                >
                  {renderBannerImage()}
                </Link>
              ) : (
                renderBannerImage()
              )}

              {bannerCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrent(
                        (prev) => (prev % bannerCount - 1 + bannerCount) % bannerCount
                      )
                    }
                    aria-label={t("পূর্ববর্তী ব্যানার", "Previous banner")}
                    className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 size-11 rounded-full bg-white/85 hover:bg-white text-gray-800 shadow items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setCurrent((prev) => (prev + 1) % bannerCount)
                    }
                    aria-label={t("পরবর্তী ব্যানার", "Next banner")}
                    className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 size-11 rounded-full bg-white/85 hover:bg-white text-gray-800 shadow items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>

                  <div className="absolute bottom-2 left-2 z-10 flex max-w-[calc(100%-1rem)] items-center overflow-x-auto rounded-full bg-black/45 px-1 backdrop-blur-sm sm:bottom-3.5 sm:left-4 sm:px-2">
                    {banners.map((b, idx) => (
                      <button
                        key={b.id || idx}
                        type="button"
                        onClick={() => setCurrent(idx)}
                        aria-label={`${t("ব্যানার", "Banner")} ${formatNum(idx + 1)}`}
                        aria-current={idx === bannerIdx ? "true" : undefined}
                        className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange-600 sm:size-8"
                      >
                        <span aria-hidden="true" className={`h-1.5 rounded-full ${
                          idx === bannerIdx
                            ? "w-4 bg-orange-400 sm:w-5"
                            : "w-1.5 bg-white/80"
                        }`} />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>

        {activeOffers && (
          <div
            className="min-w-0 overflow-hidden rounded-2xl border border-orange-200/80 bg-white shadow-xs lg:col-span-4 lg:flex lg:flex-col"
          >
            <div className="flex min-h-9 items-center justify-between gap-1 border-b border-orange-100 bg-orange-50/80 pl-3 pr-1 sm:pl-4 lg:min-h-12">
              <h2 className="flex min-w-0 items-center gap-1.5 py-1 text-xs font-extrabold leading-tight text-orange-950 lg:py-2 lg:text-sm">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-orange-100 text-orange-700 lg:size-7">
                  <Flame className="size-3 lg:size-4" aria-hidden="true" />
                </span>
                {t("হট ডিসকাউন্ট", "Hot deals")}
              </h2>

              {offerSlides.length > 1 && (
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => moveOffer(-1)}
                    aria-label={t("আগের অফার", "Previous deal")}
                    className={offerControlClass}
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveOffer(1)}
                    aria-label={t("পরের অফার", "Next deal")}
                    className={offerControlClass}
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </div>
              )}
            </div>

            <div
              onTouchStart={handleOfferTouchStart}
              onTouchEnd={handleOfferTouchEnd}
              onTouchCancel={cancelOfferTouch}
              className="touch-pan-y touch-pinch-zoom px-2 pt-2 sm:px-3 lg:min-h-0 lg:flex-1 lg:p-3"
            >
              <div
                key={safeOfferIdx}
                className={`grid gap-2 motion-safe:animate-[offerFade_250ms_ease-out] lg:h-full ${
                  activeOffers.length === 2 ? "grid-cols-2" : "grid-cols-1"
                }`}
              >
                {activeOffers.map(({ product, pricing }) => {
                  const imageUrl =
                    product.images?.find((image) => image.isPrimary)?.url ||
                    product.images?.[0]?.url;
                  const isOutOfStock =
                    product.stockStatus === "OUT_OF_STOCK" ||
                    (pricing.variant && (pricing.variant.stock ?? 0) <= 0 && !product.allowPreorder);
                  const actionLabel = pricing.variant
                    ? t("অপশন বাছুন", "Select options")
                    : t("কার্টে যোগ", "Add to cart");

                  return (
                    <div
                      key={product.id || product.slug}
                      className="flex min-w-0 flex-col gap-0.5 rounded-xl border border-orange-100 bg-orange-50/40 px-1 py-0.5 sm:gap-1 sm:px-2 sm:py-1.5 lg:gap-1.5 lg:py-2"
                    >
                      <Link
                        href={
                          product.landingEnabled
                            ? `/p/${product.slug}`
                            : `/products/${product.slug}`
                        }
                        className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-1.5 rounded-md focus-visible:outline-2 focus-visible:outline-orange-600 sm:grid-cols-[4rem_minmax(0,1fr)] lg:min-h-0 lg:flex-1 lg:grid-cols-1 lg:grid-rows-[minmax(0,1fr)_auto] lg:items-stretch"
                      >
                        <div className="relative grid aspect-square place-items-center overflow-hidden rounded-md bg-white lg:aspect-auto">
                          {imageUrl ? (
                            <Image
                              src={optimizeCloudinaryUrl(imageUrl, 400)}
                              alt=""
                              fill
                              sizes="(max-width: 639px) 56px, (max-width: 1023px) 64px, 33vw"
                              className="object-contain"
                            />
                          ) : (
                            <Package className="size-5 text-orange-300" aria-hidden="true" />
                          )}

                          {pricing.discountPercent > 0 && (
                            <span className="absolute left-0.5 top-0.5 rounded bg-red-600 px-1 text-[9px] font-bold leading-4 text-white sm:text-[10px] lg:left-1 lg:top-1 lg:text-xs">
                              −{formatNum(pricing.discountPercent)}%
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="line-clamp-2 wrap-anywhere text-xs font-bold leading-tight text-gray-950 sm:text-sm lg:min-h-[2.5em]">
                            {product.name}
                          </h3>
                          {pricing.variant?.name && (
                            <span className="block truncate text-[10px] text-gray-600">
                              {pricing.variant.name}
                            </span>
                          )}
                        </div>
                      </Link>

                      <div className="mt-auto flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
                        <span className="text-sm font-extrabold leading-none text-orange-700 sm:text-base lg:text-lg">
                          ৳{formatNum(pricing.current)}
                        </span>
                        {pricing.savings > 0 && (
                          <del className="text-[10px] font-medium text-gray-500 sm:text-xs">
                            ৳{formatNum(pricing.regular)}
                          </del>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => addOfferToCart(product, pricing, imageUrl)}
                        className="flex min-h-7 cursor-pointer items-center justify-center gap-1 rounded-md bg-orange-600 px-1 text-center text-[10px] font-bold text-white transition-colors hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-600 sm:text-xs lg:min-h-9"
                      >
                        {!isOutOfStock && <ShoppingCart className="size-3 shrink-0" aria-hidden="true" />}
                        {isOutOfStock ? t("স্টক নেই", "Out of stock") : actionLabel}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {offerSlides.length > 1 && (
              <div className="flex items-center justify-center lg:border-t lg:border-orange-100/70 lg:bg-orange-50/40">
                {offerSlides.map((slide, idx) => (
                  <button
                    key={slide[0].product.id || idx}
                    type="button"
                    onClick={() => setOfferIdx(idx)}
                    aria-label={`${t("অফার", "Deal")} ${formatNum(idx + 1)}`}
                    aria-current={idx === safeOfferIdx ? "true" : undefined}
                    className="grid size-6 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange-600 lg:size-8"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 rounded-full motion-safe:transition-all ${
                        idx === safeOfferIdx ? "w-5 bg-orange-600" : "w-1.5 bg-orange-200"
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
