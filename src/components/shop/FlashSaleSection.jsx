"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Tag, Timer, Zap } from "lucide-react";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { getProductDiscountPercent, toBanglaDigits } from "@/lib/utils";
import ProductCard from "./ProductCard";
import "./FlashSaleSection.css";

function OfferTiming({ endsAt }) {
  const { language, t } = useLanguage();
  const subscribe = useCallback((notify) => {
    if (!endsAt || endsAt <= Date.now()) return () => {};

    const interval = window.setInterval(() => {
      notify();
      if (endsAt <= Date.now()) window.clearInterval(interval);
    }, 250);

    return () => window.clearInterval(interval);
  }, [endsAt]);
  const remaining = useSyncExternalStore(
    subscribe,
    () => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)),
    () => null
  );

  if (!endsAt || remaining === 0) {
    return (
      <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-800 sm:px-3.5 sm:text-sm">
        <Tag aria-hidden="true" className="size-3.5 shrink-0 sm:size-4" />
        {t("বিশেষ অফার", "Featured deals")}
      </span>
    );
  }

  const units = [
    [Math.floor(remaining / 3600), t("ঘণ্টা", "Hours")],
    [Math.floor((remaining % 3600) / 60), t("মিনিট", "Min")],
    [remaining % 60, t("সেকেন্ড", "Sec")],
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 sm:gap-x-3">
      <span className="flex items-center gap-1.5 text-xs font-bold text-orange-900 sm:text-sm">
        <Timer aria-hidden="true" className="size-4 shrink-0 text-orange-700" />
        {t("অফার শেষ হতে বাকি", "Offer ends in")}
      </span>
      <div role="timer" className="flex items-center gap-1 sm:gap-1.5">
        {units.map(([value, label]) => {
          const digits = remaining === null ? "––" : String(value).padStart(2, "0");
          return (
            <div key={label} className="flex min-w-10 flex-col items-center rounded-lg bg-orange-700 px-1.5 py-1 text-white sm:min-w-12">
              <span className="text-base leading-none font-extrabold tabular-nums sm:text-lg">
                {language === "bn" ? toBanglaDigits(digits) : digits}
              </span>
              <span className="mt-0.5 text-[10px] leading-none font-semibold">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const railId = "home-flash-sale-products";

export default function FlashSaleSection({ products, tag, endsAt }) {
  const { language, t } = useLanguage();
  const railRef = useRef(null);
  const [scrollPosition, setScrollPosition] = useState("static");
  const maxDiscount = Math.max(...products.map(getProductDiscountPercent));
  const discount = language === "bn" ? toBanglaDigits(maxDiscount) : maxDiscount;

  const updateScrollPosition = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;

    const maxScroll = rail.scrollWidth - rail.clientWidth;
    if (maxScroll <= 1) setScrollPosition("static");
    else if (rail.scrollLeft <= 1) setScrollPosition("start");
    else if (rail.scrollLeft >= maxScroll - 1) setScrollPosition("end");
    else setScrollPosition("middle");
  }, []);

  useEffect(() => {
    const observer = new ResizeObserver(updateScrollPosition);
    observer.observe(railRef.current);
    return () => observer.disconnect();
  }, [updateScrollPosition, products.length]);

  function moveRail(direction) {
    const rail = railRef.current;
    const [first, second] = rail.children;
    if (!second) return;

    rail.scrollBy({
      left: direction * (second.offsetLeft - first.offsetLeft),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <section aria-labelledby="home-heading-flashSale" className="mx-auto max-w-7xl px-3 sm:px-6">
      <div className="isolate overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm sm:rounded-3xl">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-orange-100 px-3 py-3 sm:px-5 sm:py-3.5 lg:px-7">
          <h2 id="home-heading-flashSale" className="order-1 mr-auto flex items-center gap-1.5 text-xl leading-tight font-black tracking-tight text-slate-900 sm:gap-2 sm:text-3xl">
            <Zap aria-hidden="true" className="size-6 shrink-0 fill-amber-300 text-orange-500 sm:size-8" />
            <span>Flash <span className="text-orange-700">Sale</span></span>
          </h2>
          <div className="order-3 w-full lg:order-2 lg:w-auto">
            <OfferTiming endsAt={endsAt} />
          </div>
          <Link
            href={`/products?tag=${encodeURIComponent(tag)}`}
            className="order-2 inline-flex min-h-9 items-center gap-1 rounded-full bg-orange-700 px-3 text-xs font-bold text-white transition-colors hover:bg-orange-800 sm:min-h-10 sm:gap-1.5 sm:px-4 sm:text-sm lg:order-3"
          >
            {t("সব দেখুন", "View all")}
            <ArrowRight aria-hidden="true" className="size-3.5 sm:size-4" />
          </Link>
        </header>

        <div className="flash-sale-backdrop relative flex min-w-0 items-center gap-3 px-2 py-2.5 sm:gap-4 sm:px-6 sm:py-5 xl:pr-5 xl:pl-14">
          <Zap aria-hidden="true" className="flash-sale-bolt pointer-events-none absolute hidden xl:block" />
          <div className="relative min-w-0 flex-1 rounded-2xl border border-white bg-white/50 shadow-[0_8px_26px_-15px_#b74000a6] sm:rounded-3xl">
            <ul
              id={railId}
              ref={railRef}
              onScroll={updateScrollPosition}
              tabIndex={scrollPosition === "static" ? undefined : 0}
              aria-label={t("ফ্ল্যাশ সেলের পণ্য", "Flash sale products")}
              className="flash-sale-rail no-scrollbar grid auto-cols-[calc((100%_-_var(--gap))/2)] grid-flow-col gap-(--gap) overflow-x-auto rounded-[inherit] p-(--inset) [--gap:0.5rem] [--inset:0.375rem] sm:auto-cols-[calc((100%_-_2*var(--gap))/3)] sm:[--gap:0.75rem] sm:[--inset:0.625rem] lg:auto-cols-[calc((100%_-_3*var(--gap))/4)]"
            >
              {products.map((product) => (
                <li key={product.id} className="min-w-0 snap-start">
                  <ProductCard product={product} variant="flashSale" />
                </li>
              ))}
            </ul>

            {scrollPosition !== "static" && (
              <div className="flex justify-center gap-2 px-2 pb-1.5 sm:contents">
                <button
                  type="button"
                  aria-label={t("আগের পণ্য", "Previous products")}
                  aria-controls={railId}
                  disabled={scrollPosition === "start"}
                  onClick={() => moveRail(-1)}
                  className="flash-sale-arrow sm:-left-5"
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label={t("পরের পণ্য", "Next products")}
                  aria-controls={railId}
                  disabled={scrollPosition === "end"}
                  onClick={() => moveRail(1)}
                  className="flash-sale-arrow sm:-right-5"
                >
                  <ChevronRight aria-hidden="true" className="size-5" />
                </button>
              </div>
            )}
          </div>

          {maxDiscount > 0 && (
            <div className="relative hidden w-28 shrink-0 justify-center xl:flex">
              <div className="flash-sale-seal flex size-27 flex-col items-center justify-center text-center text-white">
                <span className="text-xs leading-none font-bold">{t("সর্বোচ্চ", "Up to")}</span>
                <strong className="mt-1 text-3xl leading-none font-black">{discount}%</strong>
                <span className="mt-1 text-xs leading-none font-extrabold">{t("ছাড়", "OFF")}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
