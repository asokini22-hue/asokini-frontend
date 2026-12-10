"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Loader2, X, ArrowRight } from "lucide-react";
import { getProducts } from "@/services/product.service";
import { toBanglaDigits } from "@/lib/utils";
import { useLanguage } from "./LanguageProvider";

function extractItems(res) {
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  return [];
}

function getThumb(product) {
  const first = product?.images?.[0];
  if (!first) return "/placeholder.png";
  return typeof first === "string" ? first : first.url || "/placeholder.png";
}

export default function LiveSearchBar({ className = "" }) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const wrapperRef = useRef(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [resultsQuery, setResultsQuery] = useState("");
  const [loadingQuery, setLoadingQuery] = useState("");
  const [open, setOpen] = useState(false);
  const trimmedQuery = query.trim();
  const loading = trimmedQuery.length >= 2 && loadingQuery === trimmedQuery;
  const visibleResults = resultsQuery === trimmedQuery ? results : [];
  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);

  // বাইরে ক্লিক করলে বা Esc চাপলে ড্রপডাউন বন্ধ হবে
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // ৩০০ms Debounce লাইভ সার্চ
  useEffect(() => {
    if (trimmedQuery.length < 2) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoadingQuery(trimmedQuery);
      try {
        const res = await getProducts({ q: trimmedQuery, limit: 6 });
        if (!cancelled) {
          setResults(extractItems(res));
          setResultsQuery(trimmedQuery);
        }
      } catch {
        if (!cancelled) {
          setResults([]);
          setResultsQuery(trimmedQuery);
        }
      } finally {
        if (!cancelled) setLoadingQuery("");
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedQuery]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    setOpen(false);
    router.push(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products");
  };

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      {/* সার্চ ফর্ম (আপনার বর্তমান ন্যাভবার স্টাইলের সাথে মিলিয়ে) */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center w-full h-11 bg-white rounded-xl border border-gray-200 focus-within:border-orange-500 shadow-2xs overflow-hidden transition-colors"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            setOpen(value.trim().length >= 2);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setOpen(true);
          }}
          placeholder={t(
            "পণ্য খুঁজুন (যেমন: বিটরুট, তসবিহ, স্প্রে)...",
            "Search products (e.g. beetroot, tasbih, spray)..."
          )}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 h-full px-3.5 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none bg-transparent"
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setResults([]);
              setResultsQuery("");
              setOpen(false);
            }}
            aria-label={t("মুছুন", "Clear")}
            className="p-1.5 text-gray-400 hover:text-gray-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          type="submit"
          aria-label={t("খুঁজুন", "Search")}
          className="h-9 w-10 mr-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
        </button>
      </form>

      {/* লাইভ সাজেশন ড্রপডাউন */}
      {open && trimmedQuery.length >= 2 && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden">
          {loading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-gray-500">
              <Loader2 className="w-4 h-4 animate-spin text-orange-500" />
              <span>{t("পণ্য খোঁজা হচ্ছে...", "Searching products...")}</span>
            </div>
          ) : visibleResults.length === 0 ? (
            <div className="py-6 px-4 text-center text-xs sm:text-sm text-gray-500">
              {t("“", "“")}<span className="font-semibold text-gray-800">{query}</span>
              {t("” দিয়ে কোনো পণ্য পাওয়া যায়নি।", "” — no products found.")}
            </div>
          ) : (
            <>
              <ul className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
                {visibleResults.map((item) => {
                  const hasSale =
                    item.salePrice && item.salePrice < item.basePrice;
                  const finalPrice = hasSale ? item.salePrice : item.basePrice;
                  const outOfStock = Number(item.stock) <= 0;

                  return (
                    <li key={item.id}>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center gap-3 p-2.5 sm:p-3 hover:bg-orange-50/60 transition-colors"
                      >
                        <img
                          src={getThumb(item)}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl object-cover border border-gray-100 shrink-0 bg-gray-50"
                        />

                        <div className="flex-1 min-w-0">
                          <p className="text-xs sm:text-sm font-semibold text-gray-900 truncate">
                            {item.name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs sm:text-sm font-bold text-orange-600">
                              ৳{formatDigits(finalPrice)}
                            </span>
                            {hasSale && (
                              <span className="text-[11px] text-gray-400 line-through">
                                ৳{formatDigits(item.basePrice)}
                              </span>
                            )}
                            {outOfStock && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 font-semibold">
                                {t("স্টক নেই", "Out of stock")}
                              </span>
                            )}
                          </div>
                        </div>

                        <ArrowRight className="w-4 h-4 text-gray-300 shrink-0" />
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {/* সব ফলাফল দেখার বাটন */}
              <button
                type="button"
                onClick={handleSubmit}
                className="w-full py-2.5 px-4 bg-gray-50 hover:bg-orange-50 border-t border-gray-100 text-xs font-bold text-orange-600 flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <span>
                  {t(
                    `“${query.trim()}”-এর সব ফলাফল দেখুন`,
                    `View all results for “${query.trim()}”`
                  )}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}