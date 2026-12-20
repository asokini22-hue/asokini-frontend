import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { getProducts } from "@/services/product.service";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { formatPrice } from "@/lib/utils";

const PAGE_SIZE = 6;

export default function OrderProductPicker({ onAdd }) {
  const { t, language } = useLanguage();
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 250);
    return () => clearTimeout(timer);
  }, [search]);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["order-products", term, page],
    queryFn: () => getProducts({ q: term, page, limit: PAGE_SIZE }),
    staleTime: 0,
  });
  const products = data?.data ?? [];
  const pages = Math.ceil((data?.meta?.total ?? 0) / PAGE_SIZE);

  return (
    <div className="rounded-xl border border-blue-200 bg-white p-2">
      <label className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 text-slate-600 focus-within:ring-2 focus-within:ring-blue-500">
        <Search className="size-4 shrink-0" />
        <input
          autoFocus
          type="search"
          aria-label={t("পণ্য খুঁজুন", "Search products")}
          placeholder={t("পণ্যের নাম লিখুন", "Search by product name")}
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="h-10 min-w-0 flex-1 text-sm outline-none"
        />
      </label>
      {isLoading || term !== search.trim() ? (
        <p className="p-3">{t("পণ্য খোঁজা হচ্ছে…", "Searching…")}</p>
      ) : isError ? (
        <button type="button" className="p-3 text-blue-700" onClick={() => refetch()}>
          {t("আবার চেষ্টা করুন", "Retry search")}
        </button>
      ) : !products.length ? (
        <p className="p-3">{t("পণ্য পাওয়া যায়নি", "No products found")}</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {products.map((product) => {
            const options = product.variants.length ? product.variants : [product];
            const available = product.isActive && (product.allowPreorder || options.some((o) => o.stock > 0));
            return (
              <button
                key={product.id}
                type="button"
                disabled={!available}
                onClick={() => onAdd(product)}
                className="flex w-full items-center justify-between gap-2 rounded-lg p-2 text-left text-sm font-medium hover:bg-blue-50 disabled:text-slate-400"
              >
                <span className="break-words">{product.name}</span>
                <span className="flex shrink-0 items-center gap-1 text-xs">
                  {!product.isActive ? t("নিষ্ক্রিয়", "Inactive") : !available ? t("স্টক নেই", "Sold out")
                    : product.variants.length ? t("ভ্যারিয়েন্ট বাছুন", "Choose variant")
                    : formatPrice(product.salePrice ?? product.basePrice, language)}
                  {available && <Plus className="size-4 text-blue-700" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-xs">
          <button type="button" aria-label={t("আগের পাতা", "Previous page")} disabled={page === 1}
            className="p-2 disabled:opacity-30" onClick={() => setPage(page - 1)}><ChevronLeft size={16} /></button>
          {page} / {pages}
          <button type="button" aria-label={t("পরের পাতা", "Next page")} disabled={page >= pages}
            className="p-2 disabled:opacity-30" onClick={() => setPage(page + 1)}><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  );
}
