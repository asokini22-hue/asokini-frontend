"use client";

import { useRef, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { LayoutGrid } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export default function CategoryAutoSlider({
  items = [],
  activeSlug = "",
  onSelect,
  onSelectAll,
  speed = 0.45,
}) {
  const { t } = useLanguage();
  const sliderRef = useRef(null);
  const isPausedRef = useRef(false);
  const resumeTimerRef = useRef(null);

  // মাউস ড্র্যাগ স্টেট
  const isDraggingRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const [draggingUI, setDraggingUI] = useState(false);

  // ক্যাটাগরি কম থাকলেও যেন বড় স্ক্রিনেও স্মুথ ইনফিনিট লুপ চলে
  const categoriesWithAll = useMemo(
    () => [
      ...(onSelectAll
        ? [{ id: "__all__", slug: "", name: t("সব পণ্য", "All products") }]
        : []),
      ...items,
    ],
    [items, onSelectAll, t]
  );
  const repeatCount = categoriesWithAll.length > 0 && categoriesWithAll.length < 6 ? 4 : 2;
  const loopItems = useMemo(() => {
    if (!categoriesWithAll.length) return [];
    const list = [];
    for (let i = 0; i < repeatCount; i++) {
      list.push(...categoriesWithAll);
    }
    return list;
  }, [categoriesWithAll, repeatCount]);

  // ডান হতে বামে (Right -> Left) অটো-স্লাইড ইঞ্জিন
  useEffect(() => {
    const el = sliderRef.current;
    if (!el || categoriesWithAll.length === 0) return;

    let rafId;
    let carry = 0;

    const step = () => {
      const singleSetWidth = el.scrollWidth / repeatCount;

      if (
        !isPausedRef.current &&
        !isDraggingRef.current &&
        singleSetWidth > 0 &&
        el.scrollWidth > el.clientWidth + 4
      ) {
        carry += speed;
        if (carry >= 1) {
          const move = Math.floor(carry);
          carry -= move;
          el.scrollLeft += move;

          // শেষ প্রান্তে গেলে নির্বিঘ্নে শুরুতে রিসেট
          if (el.scrollLeft >= singleSetWidth) {
            el.scrollLeft -= singleSetWidth;
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, [categoriesWithAll.length, repeatCount, speed]);

  const pauseAuto = () => {
    isPausedRef.current = true;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const resumeAuto = (delay = 1200) => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      isPausedRef.current = false;
    }, delay);
  };

  // ডেস্কটপ মাউস দিয়ে টেনে স্লাইড (Click & Drag)
  const handleMouseDown = (e) => {
    const el = sliderRef.current;
    if (!el) return;
    isDraggingRef.current = true;
    hasDraggedRef.current = false;
    setDraggingUI(true);
    pauseAuto();
    startXRef.current = e.pageX - el.offsetLeft;
    startScrollLeftRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e) => {
    if (!isDraggingRef.current) return;
    const el = sliderRef.current;
    if (!el) return;

    const x = e.pageX - el.offsetLeft;
    const walk = x - startXRef.current;

    if (Math.abs(walk) > 6) {
      hasDraggedRef.current = true;
    }

    el.scrollLeft = startScrollLeftRef.current - walk;

    // উভয় দিকে ইনফিনিট ড্র্যাগ র‍্যাপিং
    const singleSetWidth = el.scrollWidth / repeatCount;
    if (singleSetWidth > 0) {
      if (el.scrollLeft <= 2) {
        el.scrollLeft += singleSetWidth;
        startScrollLeftRef.current += singleSetWidth;
      } else if (el.scrollLeft >= singleSetWidth * (repeatCount - 1)) {
        el.scrollLeft -= singleSetWidth;
        startScrollLeftRef.current -= singleSetWidth;
      }
    }
  };

  const endMouseDrag = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setDraggingUI(false);
    resumeAuto(1500);
  };

  // অ্যারো বাটনে ক্লিক করে স্লাইড
  if (categoriesWithAll.length === 0) return null;

  return (
    <div
      aria-label={t("ক্যাটাগরি", "Categories")}
      className="relative overflow-hidden"
    >
      <div
        ref={sliderRef}
        onMouseEnter={pauseAuto}
        onMouseLeave={() => {
          endMouseDrag();
          resumeAuto(500);
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={endMouseDrag}
        onTouchStart={pauseAuto}
        onTouchEnd={() => resumeAuto(1800)}
        onWheel={() => {
          pauseAuto();
          resumeAuto(1500);
        }}
        className={`flex items-start gap-4 sm:gap-6 overflow-x-auto no-scrollbar py-2 select-none touch-pan-x ${
          draggingUI ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {loopItems.map((cat, idx) => {
          const isAll = cat.id === "__all__";
          const isActive = activeSlug === cat.slug;

          return (
            <button
              key={`${cat.id}-${idx}`}
              type="button"
              draggable={false}
              onClick={(e) => {
                if (hasDraggedRef.current) {
                  e.preventDefault();
                  hasDraggedRef.current = false;
                  return;
                }
                if (isAll) onSelectAll?.();
                else onSelect?.(cat);
              }}
              className={`group flex flex-col items-center gap-2 shrink-0 w-24 sm:w-28 md:w-32 focus:outline-none ${
                draggingUI ? "cursor-grabbing" : "cursor-pointer"
              }`}
            >
              <span
                className={`relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full overflow-hidden border-2 flex items-center justify-center transition-all shadow-xs ${
                  isActive
                    ? "border-orange-600 ring-2 ring-orange-200 scale-105"
                    : "border-gray-200 bg-orange-50 group-hover:border-orange-400"
                }`}
              >
                {cat.imageUrl ? (
                  <Image
                    src={cat.imageUrl}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 80px, (max-width: 768px) 96px, 112px"
                    draggable={false}
                    loading="lazy"
                    unoptimized
                    className="object-cover pointer-events-none"
                  />
                ) : (
                  <LayoutGrid
                    className={`w-8 h-8 sm:w-10 sm:h-10 ${
                      isActive ? "text-white" : "text-orange-500"
                    }`}
                  />
                )}
              </span>
              <span
                className={`text-xs sm:text-sm font-semibold text-center leading-tight line-clamp-2 ${
                  isActive
                    ? "text-orange-600"
                    : "text-gray-800 group-hover:text-orange-600"
                }`}
              >
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}