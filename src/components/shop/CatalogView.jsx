"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  SlidersHorizontal,
  X,
  Search,
  Loader2,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import ProductCard from "./ProductCard";
import FilterSidebar from "./FilterSidebar";
import { useInfiniteProducts, useCategoryTree } from "@/hooks/useProducts";
import { toBanglaDigits } from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";

const SORT_OPTIONS = [
  { value: "serial", label: "ডিফল্ট সিরিয়াল", englishLabel: "Default order" },
  { value: "featured", label: "ফিচার্ড আগে", englishLabel: "Featured first" },
  { value: "price_asc", label: "দাম: কম থেকে বেশি", englishLabel: "Price: low to high" },
  { value: "price_desc", label: "দাম: বেশি থেকে কম", englishLabel: "Price: high to low" },
  { value: "discount_desc", label: "সর্বোচ্চ ডিসকাউন্ট", englishLabel: "Biggest discount" },
  { value: "newest", label: "নতুন পণ্য", englishLabel: "Newest" },
  { value: "stock_desc", label: "স্টক বেশি আগে", englishLabel: "Most in stock" },
];

const QUICK_TABS = [
  { key: "all", label: "সব পণ্য", englishLabel: "All products" },
  { key: "featured", label: "ফিচার্ড", englishLabel: "Featured" },
  { key: "IN_STOCK", label: "স্টক আছে", englishLabel: "In stock" },
  { key: "LIMITED", label: "কম স্টক", englishLabel: "Low stock" },
];

export default function CatalogView({
  title = "সব পণ্য",
  lockedCategorySlug = null,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t, language } = useLanguage();
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // ডান হতে বামে অটো-স্লাইডারের জন্য রেফ
  const sliderRef = useRef(null);
  const isPausedRef = useRef(false);
  const resumeTimerRef = useRef(null);

  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);

  // URL থেকে বর্তমান সব ফিল্টার পড়া (রিলোডে ঠিক থাকবে)
  const filters = useMemo(
    () => ({
      category: lockedCategorySlug || searchParams.get("category") || "",
      subCategory: searchParams.get("subCategory") || "",
      minPrice: searchParams.get("minPrice") || "",
      maxPrice: searchParams.get("maxPrice") || "",
      status: searchParams.get("status") || "",
      featured: searchParams.get("featured") || "",
      onSale: searchParams.get("onSale") || "",
      tag: searchParams.get("tag") || "",
      q: searchParams.get("q") || "",
      sort: searchParams.get("sort") || "serial",
    }),
    [searchParams, lockedCategorySlug]
  );

  const [searchInput, setSearchInput] = useState(filters.q);

  const { data: catRes } = useCategoryTree();
  const categories = Array.isArray(catRes?.data) ? catRes.data : [];

  // স্লাইডারে কোন ক্যাটাগরিগুলো দেখবে (লকড ক্যাটাগরি থাকলে তার সাব-ক্যাটাগরি)
  const sliderItems = useMemo(() => {
    if (lockedCategorySlug) {
      const parent = categories.find((c) => c.slug === lockedCategorySlug);
      return Array.isArray(parent?.children) ? parent.children : [];
    }
    return categories;
  }, [categories, lockedCategorySlug]);

  // স্মুথ ইনফিনিট লুপের জন্য আইটেম ডাবল করা (৩+ ক্যাটাগরি থাকলে)
  const shouldLoop = sliderItems.length >= 3;
  const loopItems = useMemo(
    () => (shouldLoop ? [...sliderItems, ...sliderItems] : sliderItems),
    [sliderItems, shouldLoop]
  );

  // ডান হতে বামে (Right -> Left) স্মুথ অটো-স্লাইড ইঞ্জিন
  useEffect(() => {
    const el = sliderRef.current;
    if (!el || sliderItems.length === 0) return;

    let rafId;
    let carry = 0;
    const speed = 0.55; // প্রতি ফ্রেমে স্লাইড স্পিড (কম বেশি করতে পারবেন)

    const step = () => {
      if (!isPausedRef.current && el.scrollWidth > el.clientWidth + 4) {
        carry += speed;
        if (carry >= 1) {
          const move = Math.floor(carry);
          carry -= move;
          el.scrollLeft += move;

          if (shouldLoop) {
            const halfWidth = el.scrollWidth / 2;
            if (el.scrollLeft >= halfWidth) {
              el.scrollLeft -= halfWidth;
            }
          } else if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 1) {
            el.scrollLeft = 0;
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
  }, [sliderItems.length, shouldLoop]);

  const pauseAutoSlide = () => {
    isPausedRef.current = true;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const resumeAutoSlide = (delay = 0) => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    if (delay > 0) {
      resumeTimerRef.current = setTimeout(() => {
        isPausedRef.current = false;
      }, delay);
    } else {
      isPausedRef.current = false;
    }
  };

  const scrollSliderBy = (delta) => {
    const el = sliderRef.current;
    if (!el) return;
    pauseAutoSlide();
    el.scrollBy({ left: delta, behavior: "smooth" });
    resumeAutoSlide(2200);
  };

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteProducts(filters);

  const products = useMemo(
    () => data?.pages?.flatMap((page) => page?.data || []) || [],
    [data]
  );
  const totalCount = data?.pages?.[0]?.meta?.total ?? products.length;

  // URL আপডেট হেল্পার
  const updateUrlParams = (updates) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value === "" || value === null || value === undefined) {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const handleCategoryPick = (slug) => {
    if (lockedCategorySlug) {
      updateUrlParams({
        subCategory: filters.subCategory === slug ? "" : slug,
      });
    } else {
      updateUrlParams({
        category: filters.category === slug ? "" : slug,
        subCategory: "",
      });
    }
  };

  const handleReset = () => {
    setSearchInput("");
    router.push(pathname, { scroll: false });
    setMobileFilterOpen(false);
  };

  const handleQuickTab = (key) => {
    if (key === "all") {
      updateUrlParams({ featured: "", status: "" });
    } else if (key === "featured") {
      updateUrlParams({ featured: "true", status: "" });
    } else {
      updateUrlParams({ status: key, featured: "" });
    }
  };

  const activeQuickTab =
    filters.featured === "true"
      ? "featured"
      : filters.status === "IN_STOCK"
      ? "IN_STOCK"
      : filters.status === "LIMITED"
      ? "LIMITED"
      : "all";

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateUrlParams({ q: searchInput.trim() });
  };

  const isAllSelected = lockedCategorySlug
    ? !filters.subCategory
    : !filters.category;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-6">
      {/* পেজ হেডার ও সার্চ */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {title === "সব পণ্য" ? t("সব পণ্য", "All products") : title}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {t(
              `মোট ${formatDigits(totalCount)}টি পণ্য পাওয়া গেছে`,
              `${formatDigits(totalCount)} products found`
            )}
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex gap-2 w-full md:w-80">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("এই তালিকায় খুঁজুন...", "Search this list...")}
              className="w-full h-10 pl-3 pr-9 rounded-lg border border-gray-300 bg-white text-sm focus:outline-none focus:border-orange-500"
            />
            <Search className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
          </div>
          <button
            type="submit"
            className="px-4 h-10 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {t("খুঁজুন", "Search")}
          </button>
        </form>
      </div>

      {/* ইউনিক ডান-হতে-বামে স্লাইডিং ক্যাটাগরি রিবন */}
      <div id="product-categories" className="scroll-mt-20" />
      {sliderItems.length > 0 && (
        <section
          aria-label={t("ক্যাটাগরি স্লাইডার", "Category slider")}
          className="relative mb-5 rounded-2xl bg-gradient-to-r from-orange-50/80 via-white to-amber-50/80 border border-orange-100/90 p-2.5 sm:p-3 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2 px-1 mb-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              <span>
                {lockedCategorySlug
                  ? t("সাব-ক্যাটাগরি বাছাই করুন", "Browse sub-categories")
                  : t("ক্যাটাগরি অনুযায়ী দেখুন", "Explore by category")}
              </span>
            </div>

            {/* "সব দেখুন" রিসেট পিল + ডেস্কটপ স্লাইড অ্যারো */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  lockedCategorySlug
                    ? updateUrlParams({ subCategory: "" })
                    : updateUrlParams({ category: "", subCategory: "" })
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                  isAllSelected
                    ? "bg-orange-500 text-white shadow-xs"
                    : "bg-white text-gray-600 border border-gray-200 hover:border-orange-300 hover:text-orange-600"
                }`}
              >
                <LayoutGrid className="w-3 h-3" />
                <span>{t("সব", "All")}</span>
              </button>

              <div className="hidden sm:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollSliderBy(-240)}
                  aria-label={t("বামে স্লাইড করুন", "Scroll left")}
                  className="w-7 h-7 rounded-full bg-white border border-gray-200 hover:border-orange-300 text-gray-600 hover:text-orange-600 flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollSliderBy(240)}
                  aria-label={t("ডানে স্লাইড করুন", "Scroll right")}
                  className="w-7 h-7 rounded-full bg-white border border-gray-200 hover:border-orange-300 text-gray-600 hover:text-orange-600 flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* স্লাইডিং ট্র্যাক + দুই পাশে সফট ফেড */}
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-orange-50/90 to-transparent z-10 rounded-l-xl" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-amber-50/95 to-transparent z-10 rounded-r-xl" />

            <div
              ref={sliderRef}
              onMouseEnter={pauseAutoSlide}
              onMouseLeave={() => resumeAutoSlide(400)}
              onTouchStart={pauseAutoSlide}
              onTouchEnd={() => resumeAutoSlide(2000)}
              onFocusCapture={pauseAutoSlide}
              onBlurCapture={() => resumeAutoSlide(600)}
              className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar py-1 px-1"
            >
              {loopItems.map((cat, idx) => {
                const isActive = lockedCategorySlug
                  ? filters.subCategory === cat.slug
                  : filters.category === cat.slug;

                return (
                  <button
                    key={`${cat.id}-${idx}`}
                    type="button"
                    onClick={() => handleCategoryPick(cat.slug)}
                    className={`group shrink-0 inline-flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full border transition-all active:scale-95 cursor-pointer ${
                      isActive
                        ? "bg-gradient-to-r from-orange-600 to-amber-500 text-white border-orange-500 shadow-md shadow-orange-500/25 ring-2 ring-orange-200"
                        : "bg-white/95 hover:bg-orange-50/90 text-gray-800 border-gray-200/90 hover:border-orange-300 shadow-2xs"
                    }`}
                  >
                    {/* ক্যাটাগরি থাম্বনেইল */}
                    <span
                      className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full overflow-hidden shrink-0 flex items-center justify-center border-2 transition-transform group-hover:scale-105 ${
                        isActive
                          ? "border-white/90 bg-white/20"
                          : "border-orange-100 bg-orange-50"
                      }`}
                    >
                      {cat.imageUrl ? (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <LayoutGrid
                          className={`w-4 h-4 ${
                            isActive ? "text-white" : "text-orange-500"
                          }`}
                        />
                      )}
                    </span>

                    {/* ক্যাটাগরি নাম */}
                    <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
                      {cat.name}
                    </span>

                    {/* অ্যাক্টিভ ইন্ডিকেটর ডট */}
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* কুইক ট্যাব, মোবাইল ফিল্টার বাটন ও ৭ ধরনের সর্টিং */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 bg-white p-3 rounded-xl border border-gray-200">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleQuickTab(tab.key)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeQuickTab === tab.key
                  ? "bg-orange-500 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-orange-50 hover:text-orange-600"
              }`}
            >
              {t(tab.label, tab.englishLabel)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {/* মোবাইল ফিল্টার ট্রিগার */}
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden flex items-center gap-1.5 h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold text-gray-700 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-orange-600" />
            <span>{t("ফিল্টার", "Filters")}</span>
          </button>

          {/* ৭ ধরনের সর্টিং ড্রপডাউন */}
          <select
            value={filters.sort}
            onChange={(e) => updateUrlParams({ sort: e.target.value })}
            aria-label={t("সর্ট করুন", "Sort products")}
            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs sm:text-sm font-medium text-gray-700 focus:outline-none focus:border-orange-500"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {t(opt.label, opt.englishLabel)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* মূল গ্রিড: বাম পাশে সাইডবার + ডানে প্রোডাক্ট */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* ডেস্কটপ সাইডবার */}
        <aside className="hidden lg:block lg:col-span-1 sticky top-20">
          <FilterSidebar
            categories={categories}
            filters={filters}
            onFilterChange={updateUrlParams}
            onReset={handleReset}
            lockedCategorySlug={lockedCategorySlug}
          />
        </aside>

        {/* প্রোডাক্ট গ্রিড */}
        <div className="lg:col-span-4">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-xl border border-gray-200 p-3 space-y-3 animate-pulse"
                >
                  <div className="aspect-square bg-gray-200 rounded-lg" />
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-9 bg-gray-200 rounded-lg" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
              <p className="text-gray-700 font-semibold mb-2">
                {t(
                  "আপনার ফিল্টার অনুযায়ী কোনো পণ্য পাওয়া যায়নি",
                  "No products match your filters."
                )}
              </p>
              <p className="text-xs text-gray-500 mb-4">
                {t(
                  "অন্য ক্যাটাগরি বা দামের সীমা দিয়ে চেষ্টা করুন।",
                  "Try a different category or price range."
                )}
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {t("ফিল্টার রিসেট করুন", "Reset filters")}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
                {products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    priority={index < 3}
                  />
                ))}
              </div>

              {/* "আরো পণ্য দেখুন" (useInfiniteQuery) */}
              {hasNextPage && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    disabled={isFetchingNextPage}
                    onClick={() => fetchNextPage()}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-white hover:bg-orange-50 text-orange-600 border border-orange-300 font-semibold text-sm rounded-xl shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isFetchingNextPage && (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    )}
                    <span>
                      {isFetchingNextPage
                        ? t("লোড হচ্ছে...", "Loading...")
                        : t("আরো পণ্য দেখুন", "Load more products")}
                    </span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* মোবাইল ফিল্টার ড্রয়ার */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileFilterOpen(false)}
            className="fixed inset-0 bg-black/50"
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-gray-50 h-full overflow-y-auto p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-gray-900">
                {t("ফিল্টার করুন", "Filter products")}
              </span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-1.5 text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterSidebar
              categories={categories}
              filters={filters}
              onFilterChange={(u) => {
                updateUrlParams(u);
                setMobileFilterOpen(false);
              }}
              onReset={handleReset}
              lockedCategorySlug={lockedCategorySlug}
            />
          </div>
        </div>
      )}
    </div>
  );
}
