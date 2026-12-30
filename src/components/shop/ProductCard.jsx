"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ShoppingCart, ArrowRight, Package } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import {
  formatPrice,
  getProductDiscountPercent,
  getStockBadge,
  toBanglaDigits,
  optimizeCloudinaryUrl,
} from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { useCampaignProduct } from "@/hooks/useCampaign";

export default function ProductCard({ product: sourceProduct, priority = false, variant = "default" }) {
  const product = useCampaignProduct(sourceProduct);
  const router = useRouter();
  const { t, language } = useLanguage();
  const addItem = useCartStore((state) => state.addItem);
  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);

  const images = product?.images || [];
  const imageUrl = images.find((img) => img.isPrimary)?.url || images[0]?.url;

  const isFlashSale = variant === "flashSale";

  const variants = product?.variants || [];
  const [previewId, setPreviewId] = useState(null);
  const colors = new Map();
  for (const option of variants) {
    const key = option.color?.trim().toLowerCase();
    if (!key || !option.imageUrl || !images.some((image) => image.url === option.imageUrl)) continue;
    if (!colors.has(key) || (!colors.get(key).stock && option.stock)) colors.set(key, option);
  }
  const previews = [...colors.values()];
  const preview = previews.find((option) => option.id === previewId);
  const primaryImage = preview?.imageUrl || imageUrl || "/placeholder.png";
  const productHref = `/products/${product.slug}${preview ? "?variant=" + encodeURIComponent(preview.id) : ""}`;
  const hasVariants = variants.length > 0;

  // ডকুমেন্টেশন §৫(গ) অনুযায়ী effectivePrice, প্রাইস রেঞ্জ ও ডিসকাউন্ট হিসাব
  let displayPrice = "";
  let strikePrice = null;
  const discountPercent = getProductDiscountPercent(product);
  let effectivePrice = product?.salePrice ?? product?.basePrice ?? 0;

  if (hasVariants) {
    const variantPrices = variants.map((v) => v.salePrice ?? v.price);
    const minPrice = Math.min(...variantPrices);
    const maxPrice = Math.max(...variantPrices);
    effectivePrice = minPrice;

    displayPrice =
      minPrice !== maxPrice
        ? `${formatPrice(minPrice, language)}–${formatPrice(maxPrice, language)}`
        : formatPrice(minPrice, language);
  } else {
    displayPrice = formatPrice(effectivePrice, language);
    if (product?.salePrice && product.salePrice < product.basePrice) {
      strikePrice = product.basePrice;
    }
  }

  const stockBadge = getStockBadge(product?.stockStatus);
  const stockLabelEn = {
    IN_STOCK: "In stock",
    LIMITED: "Limited stock",
    PREORDER: "Available for preorder",
    OUT_OF_STOCK: "Out of stock",
  }[product?.stockStatus] || "In stock";
  const isOutOfStock = product?.stockStatus === "OUT_OF_STOCK";
  const actionLabel = hasVariants
    ? t("অপশন বাছুন", "Select options")
    : t("কার্টে যোগ", "Add to cart");

  const handleAddToCart = () => {
    if (isOutOfStock) return;

    // ভ্যারিয়েন্ট থাকলে সিলেক্ট করার জন্য প্রোডাক্ট পেজে নিয়ে যাবে
    if (hasVariants) {
      router.push(productHref);
      return;
    }

    addItem({
      productId: product.id,
      variantId: null,
      slug: product.slug,
      name: product.name,
      variantName: null,
      image: primaryImage,
      price: effectivePrice,
      quantity: 1,
    });

    toast.success(t("পণ্যটি কার্টে যোগ হয়েছে!", "Product added to cart!"));
  };

  return (
    <div className={isFlashSale
      ? "group flex h-full min-w-0 flex-col rounded-2xl border border-orange-100 bg-white p-2 shadow-[0_5px_14px_-7px_#c2410c66] sm:rounded-3xl sm:p-3"
      : "group bg-white rounded-xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"}
    >
      {/* প্রোডাক্ট ইমেজ ও ব্যাজ */}
      <Link
        href={productHref}
        aria-label={isFlashSale && !imageUrl ? product.name : undefined}
        className={isFlashSale
          ? "relative grid aspect-square w-full place-items-center overflow-hidden rounded-xl bg-stone-50 sm:aspect-[5/4] sm:rounded-2xl"
          : "relative aspect-square w-full bg-gray-100 overflow-hidden block"}
      >
        {isFlashSale && !imageUrl ? (
          <Package aria-hidden="true" className="size-9 text-orange-300" />
        ) : (
          <Image
            src={optimizeCloudinaryUrl(primaryImage, 500)}
            alt={product.name}
            fill
            priority={priority}
            sizes={isFlashSale
              ? "(max-width: 639px) 46vw, (max-width: 1023px) 30vw, (max-width: 1279px) 22vw, 240px"
              : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"}
            className={isFlashSale
              ? "object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
              : "object-cover group-hover:scale-105 transition-transform duration-300"}
          />
        )}

        {/* ডিসকাউন্ট ব্যাজ (-১৩%) */}
        {discountPercent > 0 && (
          <span className={isFlashSale
            ? "absolute top-1.5 left-1.5 rounded-full bg-linear-to-b from-red-500 to-red-700 px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs sm:top-2 sm:left-2 sm:px-2.5 sm:text-xs"
            : "absolute top-2 left-2 bg-red-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-md shadow-xs"}
          >
            -{formatDigits(discountPercent)}%
          </span>
        )}

        {/* ৪ ধরনের স্টক স্ট্যাটাস ব্যাজ */}
        <span
          className={`${isFlashSale
            ? "absolute top-1.5 right-1.5 max-w-[60%] rounded-full px-1.5 py-0.5 text-right text-[10px] leading-tight font-semibold sm:top-2 sm:right-2 sm:px-2 sm:text-[11px]"
            : "absolute top-2 right-2 text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-md"} ${stockBadge.className}`}
        >
          {t(stockBadge.label, stockLabelEn)}
        </span>
      </Link>

      {/* প্রোডাক্ট তথ্য */}
      <div className={isFlashSale ? "flex flex-1 flex-col pt-2.5 sm:pt-3" : "p-3 flex flex-col flex-1"}>
        <Link
          href={productHref}
          className={isFlashSale
            ? "line-clamp-2 min-h-[2.5em] text-sm leading-tight font-bold wrap-anywhere text-slate-900 transition-colors hover:text-orange-700 sm:text-base"
            : "text-base font-semibold text-gray-900 hover:text-orange-600 line-clamp-2 min-h-[2.5rem] leading-snug transition-colors"}
        >
          {product.name}
        </Link>
        {previews.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {previews.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={option === preview}
                onClick={() => setPreviewId(option.id)}
                className="rounded-lg border border-gray-200 px-2 py-1 text-xs text-gray-700 hover:border-orange-400 aria-pressed:border-orange-500 aria-pressed:bg-orange-50"
              >
                {option.color}
              </button>
            ))}
          </div>
        )}

        {/* প্রাইসিং */}
        <div className={isFlashSale ? "mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5" : "mt-2 flex items-baseline gap-2 flex-wrap"}>
          <span className={isFlashSale ? "text-base leading-tight font-extrabold text-orange-700 sm:text-xl" : "text-base font-bold text-orange-600"}>
            {displayPrice}
          </span>
          {strikePrice && (
            <span className={isFlashSale ? "text-xs font-medium text-slate-500 line-through sm:text-sm" : "text-xs text-gray-400 line-through"}>
              {formatPrice(strikePrice, language)}
            </span>
          )}
        </div>

        {/* অ্যাকশন বাটন: কমলা "কার্টে যোগ" / "স্টক নেই" + অ্যারো (→) */}
        <div className={isFlashSale ? "mt-auto flex pt-2.5 sm:pt-3" : "mt-auto pt-3 flex items-center gap-1.5"}>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 transition-colors ${isFlashSale
              ? "min-h-11 rounded-xl px-1.5 py-1 text-xs leading-tight font-bold sm:px-2.5 sm:text-sm"
              : "h-9 rounded-lg px-2.5 text-xs font-semibold sm:text-sm"} ${
              isOutOfStock
                ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                : isFlashSale
                  ? "bg-linear-to-b from-[#d74900] to-[#bf3800] text-white shadow-xs hover:from-[#bf3800] hover:to-[#a62f00]"
                  : "bg-orange-500 hover:bg-orange-600 text-white shadow-xs"
            }`}
          >
            {!isOutOfStock && <ShoppingCart className="w-3.5 h-3.5 shrink-0" />}
            <span className={isFlashSale ? "text-center" : "truncate"}>
              {isOutOfStock ? t("স্টক নেই", "Out of stock") : actionLabel}
            </span>
          </button>

          {!isFlashSale && (
            <Link
              href={productHref}
              aria-label={t("বিস্তারিত দেখুন", "View details")}
              className="h-9 w-9 shrink-0 rounded-lg border border-orange-200 bg-orange-50 hover:bg-orange-500 text-orange-600 hover:text-white flex items-center justify-center transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
