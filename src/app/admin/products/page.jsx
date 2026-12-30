"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Megaphone,
  Trash2,
  Copy,
  Save,
  Search,
  Loader2,
} from "lucide-react";
import { getProducts } from "@/services/product.service";
import {
  deleteAdminProduct,
  getAdminProduct,
  reorderAdminProducts,
  updateAdminProduct,
} from "@/services/admin.service";
import { HOME_PRODUCT_SECTIONS } from "@/lib/homeProductSections";
import {
  formatPrice,
  getStockBadge,
  toBanglaDigits,
  optimizeCloudinaryUrl,
} from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<Loader2 className="mx-auto size-6 animate-spin text-orange-600" />}>
      <AdminProductList />
    </Suspense>
  );
}

function AdminProductList() {
  const category = useSearchParams().get("category") ?? "";
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();
  const [search, setSearch] = useState("");
  const [serialMap, setSerialMap] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ["admin-products", search, category],
    queryFn: () => getProducts({ q: search, category, sort: "serial", limit: 100 }),
    staleTime: 0,
    gcTime: 0,
  });

  const products = Array.isArray(data?.data) ? data.data : [];

  const sectionMutation = useMutation({
    mutationFn: async ({ id, tag, selected }) => {
      const { data: latestProduct } = await getAdminProduct(id);
      const tags = new Set(latestProduct.tags);
      if (selected) {
        tags.add(tag);
      } else {
        tags.delete(tag);
      }

      const formData = new FormData();
      formData.append("tags", JSON.stringify([...tags]));
      return updateAdminProduct(id, formData);
    },
    onSuccess: async (_, { id }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-products"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-product", id] }),
        queryClient.invalidateQueries({ queryKey: ["products"] }),
      ]);
      toast.success(t("হোমপেজ সেকশন আপডেট হয়েছে।", "Homepage sections updated."));
    },
    onError: (err) =>
      toast.error(err?.message || t("সেকশন আপডেট করা যায়নি।", "Could not update homepage sections.")),
  });

  const reorderMutation = useMutation({
    mutationFn: (items) => reorderAdminProducts(items),
    onSuccess: async (_, items) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      setSerialMap((current) => {
        const remaining = { ...current };
        for (const { id, serialOrder } of items) {
          if (Number(current[id]) === serialOrder) delete remaining[id];
        }
        return remaining;
      });
      toast.success(t("সিরিয়াল অর্ডার আপডেট হয়েছে!", "Product order updated!"));
    },
    onError: (err) => toast.error(err?.message || t("সিরিয়াল আপডেট ব্যর্থ হয়েছে।", "Could not update product order.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminProduct(id),
    onSuccess: () => {
      toast.success(t("প্রোডাক্ট ডিলিট করা হয়েছে।", "Product deleted."));
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    },
    onError: (err) => toast.error(err?.message || t("ডিলিট করতে সমস্যা হয়েছে।", "Could not delete the product.")),
  });

  const handleSaveOrder = () => {
    const items = products.map(({ id, serialOrder }) => ({
      id,
      serialOrder: Number(serialMap[id] ?? serialOrder) || 0,
    }));
    reorderMutation.mutate(items);
  };

  const copyLandingLink = (slug) => {
    const base =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (typeof window !== "undefined" ? window.location.origin : "");
    navigator.clipboard.writeText(`${base}/p/${slug}`);
    toast.success(t("ল্যান্ডিং পেজ লিংক কপি হয়েছে!", "Landing page link copied!"));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {t("প্রোডাক্ট ম্যানেজমেন্ট", "Product management")} (
            {language === "en" ? products.length : toBanglaDigits(products.length)})
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {t(
              "পণ্যের পাশে ফ্ল্যাশ সেল বা হট প্রোডাক্ট চাপলেই হোমপেজে যোগ হবে।",
              "Select Flash Sale or Hot Products beside an existing product to show it on the homepage."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {products.length > 0 && (
            <button
              type="button"
              disabled={reorderMutation.isPending}
              onClick={handleSaveOrder}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-300 hover:border-orange-500 text-gray-800 text-xs sm:text-sm font-semibold rounded-xl"
            >
              {reorderMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4 text-orange-600" />
              )}
              <span>{t("সিরিয়াল সেভ", "Save order")}</span>
            </button>
          )}

          <Link
            href="/admin/products/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{t("নতুন প্রোডাক্ট", "New product")}</span>
          </Link>
        </div>
      </div>

      {category && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-lg bg-orange-50 px-3 py-1.5 text-orange-800">
            {t("ক্যাটাগরি", "Category")} · {category}
          </span>
          <Link href="/admin/products" className="font-semibold text-orange-700 hover:underline">
            {t("সব পণ্য দেখুন", "Show all products")}
          </Link>
        </div>
      )}

      {/* সার্চ */}
      <div className="relative max-w-sm">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("পণ্যের নাম দিয়ে খুঁজুন...", "Search by product name...")}
          className="w-full h-10 pl-3.5 pr-9 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:border-orange-500"
        />
        <Search className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
      </div>

      {/* টেবিল */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-gray-400">{t("লোড হচ্ছে...", "Loading...")}</div>
        ) : products.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            {t("কোনো প্রোডাক্ট পাওয়া যায়নি।", "No products found.")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500">
                <tr>
                  <th className="px-4 py-3">{t("পণ্য", "Product")}</th>
                  <th className="px-4 py-3">{t("দাম", "Price")}</th>
                  <th className="px-4 py-3">{t("স্টক", "Stock")}</th>
                  <th className="px-4 py-3">{t("সিরিয়াল", "Order")}</th>
                  <th className="px-4 py-3">{t("হোমপেজ সেকশন", "Homepage sections")}</th>
                  <th className="px-4 py-3 text-right">{t("অ্যাকশন", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((product) => {
                  const img =
                    product.images?.find((i) => i.isPrimary)?.url ||
                    product.images?.[0]?.url ||
                    "/placeholder.png";
                  const badge = getStockBadge(product.stockStatus);

                  return (
                    <tr key={product.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                            <Image
                              src={optimizeCloudinaryUrl(img, 120)}
                              alt={product.name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900 line-clamp-1">
                              {product.name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-gray-400">/{product.slug}</span>
                              {product.landingEnabled && (
                                <span className="text-[10px] font-bold bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded">
                                  Landing
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 font-semibold text-gray-900 whitespace-nowrap">
                        {formatPrice(product.salePrice ?? product.basePrice, language)}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-md ${badge.className}`}
                        >
                          {language === "en" ? product.stock : toBanglaDigits(product.stock)} (
                          {t(
                            badge.label,
                            {
                              "স্টক আছে": "In stock",
                              "সীমিত স্টক": "Limited stock",
                              "অর্ডার নেওয়া হচ্ছে": "Preorder",
                              "স্টক শেষ": "Out of stock",
                            }[badge.label]
                          )})
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <input
                          type="number"
                          value={serialMap[product.id] ?? product.serialOrder ?? 0}
                          onChange={(e) =>
                            setSerialMap({ ...serialMap, [product.id]: e.target.value })
                          }
                          className="w-16 h-8 px-2 rounded-lg border border-gray-300 text-xs text-center"
                        />
                      </td>

                      <td className="px-4 py-3">
                        <div
                          role="group"
                          aria-label={`${t("হোমপেজ সেকশন", "Homepage sections")} · ${product.name}`}
                          className="flex min-w-36 flex-wrap gap-1.5"
                        >
                          {HOME_PRODUCT_SECTIONS.map(({ tag, label, labelEn }) => {
                            const selected = product.tags?.includes(tag) ?? false;
                            const saving =
                              sectionMutation.isPending &&
                              sectionMutation.variables?.id === product.id &&
                              sectionMutation.variables.tag === tag;
                            return (
                              <button
                                key={tag}
                                type="button"
                                aria-pressed={selected}
                                disabled={sectionMutation.isPending}
                                onClick={() =>
                                  sectionMutation.mutate({ id: product.id, tag, selected: !selected })
                                }
                                className={`inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border px-2 text-xs font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-orange-600 disabled:cursor-wait ${
                                  selected
                                    ? "border-orange-300 bg-orange-50 text-orange-800"
                                    : "border-gray-200 bg-white text-gray-600 hover:border-orange-300"
                                }`}
                              >
                                {saving && <Loader2 className="size-3 animate-spin" aria-hidden="true" />}
                                {t(label, labelEn)}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {product.landingEnabled && (
                            <button
                              type="button"
                              onClick={() => copyLandingLink(product.slug)}
                              title="Copy Landing Link"
                              className="p-1.5 rounded-lg text-orange-600 hover:bg-orange-50"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          )}
                          <Link href={`/admin/campaigns?product=${encodeURIComponent(product.id)}`}
                            title={t("ক্যাম্পেইন", "Campaign")} aria-label={t("ক্যাম্পেইন", "Campaign") + " · " + product.name}
                            className={`rounded-lg p-1.5 hover:bg-green-100 ${product.campaign?.enabled ? "bg-green-50 text-green-800" : "text-gray-600"}`}>
                            <Megaphone className="size-4" />
                          </Link>
                          <Link
                            href={`/admin/products/${product.id}/edit`}
                            title={t("এডিট", "Edit")}
                            className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-orange-600"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  t(
                                    `"${product.name}" ডিলিট করতে চান?`,
                                    `Delete "${product.name}"?`
                                  )
                                )
                              ) {
                                deleteMutation.mutate(product.id);
                              }
                            }}
                            title={t("ডিলিট", "Delete")}
                            className="p-1.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
