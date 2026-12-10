"use client";

import { useState, useEffect } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { toBanglaDigits } from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";

const STATUS_OPTIONS = [
  { value: "", label: "সব স্ট্যাটাস" },
  { value: "IN_STOCK", label: "স্টক আছে" },
  { value: "LIMITED", label: "সীমিত স্টক" },
  { value: "PREORDER", label: "অর্ডার নেওয়া হচ্ছে" },
];

export default function FilterSidebar({
  categories = [],
  filters,
  onFilterChange,
  onReset,
  lockedCategorySlug = null,
}) {
  const { t, language } = useLanguage();
  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);
  const [minPrice, setMinPrice] = useState(filters.minPrice || "");
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice || "");

  // URL বদলালে ইনপুট সিঙ্ক রাখা
  useEffect(() => {
    setMinPrice(filters.minPrice || "");
    setMaxPrice(filters.maxPrice || "");
  }, [filters.minPrice, filters.maxPrice]);

  const handlePriceApply = (e) => {
    e.preventDefault();
    onFilterChange({ minPrice: minPrice.trim(), maxPrice: maxPrice.trim() });
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-6">
      {/* হেডার ও রিসেট */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2 font-bold text-gray-900 text-sm">
          <SlidersHorizontal className="w-4 h-4 text-orange-600" />
          <span>{t("ফিল্টার", "Filters")}</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-orange-600 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t("রিসেট", "Reset")}</span>
        </button>
      </div>

      {/* ক্যাটাগরি ও সাব-ক্যাটাগরি ট্রি (/category/[slug] পেজে লক থাকবে) */}
      {!lockedCategorySlug && categories.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-2.5">
            {t("ক্যাটাগরি", "Categories")}
          </h3>
          <ul className="space-y-1.5 text-sm">
            <li>
              <button
                type="button"
                onClick={() => onFilterChange({ category: "", subCategory: "" })}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg transition-colors ${
                  !filters.category
                    ? "bg-orange-50 text-orange-600 font-semibold"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                {t("সব ক্যাটাগরি", "All categories")}
              </button>
            </li>

            {categories.map((cat) => {
              const isParentActive = filters.category === cat.slug && !filters.subCategory;
              return (
                <li key={cat.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => onFilterChange({ category: cat.slug, subCategory: "" })}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                      isParentActive
                        ? "bg-orange-50 text-orange-600 font-semibold"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <span className="truncate">{cat.name}</span>
                    {typeof cat.productCount === "number" && (
                      <span className="text-xs text-gray-400">
                        ({formatDigits(cat.productCount)})
                      </span>
                    )}
                  </button>

                  {/* সাব-ক্যাটাগরি */}
                  {cat.children?.length > 0 && (
                    <ul className="pl-4 space-y-1 border-l border-gray-200 ml-3">
                      {cat.children.map((sub) => {
                        const isSubActive = filters.subCategory === sub.slug;
                        return (
                          <li key={sub.id}>
                            <button
                              type="button"
                              onClick={() =>
                                onFilterChange({ category: cat.slug, subCategory: sub.slug })
                              }
                              className={`w-full flex items-center justify-between px-2 py-1 rounded-md text-xs transition-colors ${
                                isSubActive
                                  ? "bg-orange-50 text-orange-600 font-semibold"
                                  : "text-gray-600 hover:bg-gray-50"
                              }`}
                            >
                              <span className="truncate">{sub.name}</span>
                              {typeof sub.productCount === "number" && (
                                <span className="text-[11px] text-gray-400">
                                  ({formatDigits(sub.productCount)})
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* প্রাইস রেঞ্জ */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-2.5">
          {t("দামের সীমা (৳)", "Price range (৳)")}
        </h3>
        <form onSubmit={handlePriceApply} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder={t("সর্বনিম্ন", "Minimum")}
              className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-orange-500"
            />
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder={t("সর্বোচ্চ", "Maximum")}
              className="w-full h-9 px-2.5 rounded-lg border border-gray-300 text-xs focus:outline-none focus:border-orange-500"
            />
          </div>
          <button
            type="submit"
            className="w-full h-8 bg-gray-900 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            {t("প্রাইস অ্যাপ্লাই করুন", "Apply price")}
          </button>
        </form>
      </div>

      {/* স্টক স্ট্যাটাস */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-2.5">
          {t("স্টক স্ট্যাটাস", "Stock status")}
        </h3>
        <div className="space-y-1.5">
          {STATUS_OPTIONS.map((opt) => (
            <label
              key={opt.value || "all"}
              className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer"
            >
              <input
                type="radio"
                name="stockStatus"
                checked={(filters.status || "") === opt.value}
                onChange={() => onFilterChange({ status: opt.value })}
                className="accent-orange-600"
              />
              <span>
                {t(
                  opt.label,
                  {
                    "সব স্ট্যাটাস": "All",
                    "স্টক আছে": "In stock",
                    "সীমিত স্টক": "Limited stock",
                    "অর্ডার নেওয়া হচ্ছে": "Available for preorder",
                  }[opt.label]
                )}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* স্পেশাল টগল */}
      <div className="space-y-2 pt-2 border-t border-gray-100">
        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.onSale === "true"}
            onChange={(e) =>
              onFilterChange({ onSale: e.target.checked ? "true" : "" })
            }
            className="accent-orange-600 rounded"
          />
          <span>{t("ডিসকাউন্ট অফার (On Sale)", "On sale")}</span>
        </label>

        <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
          <input
            type="checkbox"
            checked={filters.featured === "true"}
            onChange={(e) =>
              onFilterChange({ featured: e.target.checked ? "true" : "" })
            }
            className="accent-orange-600 rounded"
          />
          <span>{t("ফিচার্ড পণ্য", "Featured products")}</span>
        </label>
      </div>
    </div>
  );
}