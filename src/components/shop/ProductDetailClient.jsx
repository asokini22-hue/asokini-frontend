"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Zap, Plus, Minus, Truck, ShieldCheck, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import ProductLandingRenderer from "@/components/landing/ProductLandingRenderer";
import { getSectionStyleProps } from "@/lib/sectionThemes";
import { normalizeVariantSizes } from "@/lib/productVariants";
import CheckoutForm from "@/components/shop/CheckoutForm";
import ProductReviewsSection from "@/components/shop/ProductReviewsSection";
import ProductVariantPicker from "@/components/shop/ProductVariantPicker";
import DeliveryEstimate from "@/components/shop/DeliveryEstimate";
import VideoFacade from "@/components/landing/VideoFacade";
import {
  DEFAULT_DELIVERY_CHARGES,
  formatPrice,
  getDiscountPercent,
  getStockBadge,
  toBanglaDigits,
  optimizeCloudinaryUrl,
} from "@/lib/utils";
import { trackEvent } from "@/lib/fbpixel";
import { useLanguage } from "@/components/shared/LanguageProvider";
import LanguageToggle from "@/components/shared/LanguageToggle";

export default function ProductDetailClient({
  product,
  settings,
  focusedMode = false,
}) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const addItem = useCartStore((state) => state.addItem);
  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);

  const images = product?.images?.length
    ? [...product.images].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    : [{ url: "/placeholder.png" }];
  const [imageIndex, setImageIndex] = useState(null);
  const selectedImageIndex = images[imageIndex]
    ? imageIndex
    : Math.max(0, images.findIndex((image) => image.isPrimary));
  const selectedImage = images[selectedImageIndex].url;

  const variants = normalizeVariantSizes(product?.variants || []);
  const hasVariants = variants.length > 0;

  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId)
    ?? variants.find((variant) => variant.stock > 0)
    ?? variants[0];
  const [requestedQuantity, setQuantity] = useState(1);
  const viewedProductId = useRef(null);

  // দাম ও ডিসকাউন্ট হিসাব
  const basePrice = hasVariants ? selectedVariant?.price : product?.basePrice;
  const salePrice = hasVariants ? selectedVariant?.salePrice : product?.salePrice;
  const effectivePrice = salePrice ?? basePrice ?? 0;
  const discountPercent = getDiscountPercent(basePrice, salePrice);

  const availableStock = hasVariants ? selectedVariant?.stock ?? 0 : product?.stock ?? 0;
  const isOutOfStock =
    !product.allowPreorder && (hasVariants ? availableStock <= 0 : product.stockStatus === "OUT_OF_STOCK");
  const orderUnavailableMessage = isOutOfStock ? t("স্টক নেই", "Out of stock") : null;
  const cannotOrder = Boolean(orderUnavailableMessage);
  const maxQuantity = product.allowPreorder ? 50 : Math.max(1, Math.min(50, availableStock));
  const quantity = Math.min(requestedQuantity, maxQuantity);
  const itemsTotal = effectivePrice * quantity;
  const variantPicker = (
    <ProductVariantPicker
      variants={variants}
      selected={selectedVariant}
      onSelect={setSelectedVariantId}
      allowPreorder={product.allowPreorder}
    />
  );
  const quantityControls = (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
      <div className="flex items-center gap-3">
        <span className="text-sm font-semibold text-gray-800">{t("পরিমাণ", "Quantity")}</span>
        <div className="flex items-center rounded-xl border border-gray-300 bg-white">
          <button
            type="button"
            onClick={() => setQuantity(quantity - 1)}
            aria-label={t("কমান", "Decrease quantity")}
            disabled={cannotOrder || quantity === 1}
            className="p-2.5 text-gray-600 hover:text-orange-600 disabled:opacity-50"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="px-4 text-sm font-bold text-gray-900">{formatDigits(quantity)}</span>
          <button
            type="button"
            onClick={() => setQuantity(quantity + 1)}
            aria-label={t("বাড়ান", "Increase quantity")}
            disabled={cannotOrder || quantity >= maxQuantity}
            className="p-2.5 text-gray-600 hover:text-orange-600 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="flex items-baseline gap-2 text-sm">
        <span className="text-gray-600">{t("পণ্যের মোট দাম", "Items total")}</span>
        <output className="text-lg font-bold text-orange-700" aria-label={t("পণ্যের মোট দাম", "Items total")}>
          {formatPrice(itemsTotal, language)}
        </output>
      </div>
    </div>
  );
  const selectedStockStatus = isOutOfStock
    ? "OUT_OF_STOCK"
    : hasVariants && availableStock === 0
      ? "PREORDER"
      : product.stockStatus;
  const stockBadge = getStockBadge(selectedStockStatus);
  const stockLabelEn = {
    IN_STOCK: "In stock",
    LIMITED: "Limited stock",
    PREORDER: "Available for preorder",
    OUT_OF_STOCK: "Out of stock",
  }[selectedStockStatus] || "In stock";

  // পেজ লোডে Meta Pixel ViewContent ইভেন্ট
  useEffect(() => {
    if (!product?.id || viewedProductId.current === product.id) return;
    viewedProductId.current = product.id;
    trackEvent("ViewContent", {
      content_ids: [product.id],
      content_name: product.name,
      content_type: "product",
      value: effectivePrice,
      currency: "BDT",
    });
  }, [product?.id, product?.name, effectivePrice]);

  // ১-স্টেপ ল্যান্ডিং COD ফর্মের জন্য সিলেক্টেড আইটেম
  const directOrderItem = {
    productId: product.id,
    variantId: selectedVariant?.id || null,
    slug: product.slug,
    name: product.name,
    variantName: selectedVariant?.name || null,
    image: selectedImage,
    price: effectivePrice,
    quantity,
  };

  const addSelectionToCart = () => {
    if (cannotOrder) return false;
    const cartQuantity = useCartStore.getState().items.find(
      (item) => item.productId === directOrderItem.productId && item.variantId === directOrderItem.variantId
    )?.quantity ?? 0;
    if (cartQuantity + quantity > maxQuantity) {
      toast.error(t("এই পরিমাণ পণ্য কার্টে যোগ করা যাবে না।", "This quantity cannot be added to the cart."));
      return false;
    }
    addItem(directOrderItem);
    return true;
  };

  const handleAddToCart = () => {
    if (!addSelectionToCart()) return;
    trackEvent("AddToCart", {
      content_ids: [product.id],
      content_name: product.name,
      content_type: "product",
      value: itemsTotal,
      currency: "BDT",
    });
    toast.success(t("পণ্যটি কার্টে যোগ হয়েছে!", "Product added to cart!"));
  };

  const handleOrderNow = () => {
    if (cannotOrder) return;

    // ল্যান্ডিং পেজ অন থাকলে নিচের ১-স্টেপ অর্ডার ফর্মে স্ক্রল করবে
    if (product.landingEnabled || focusedMode) {
      const el = document.getElementById("landing-order-form");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }

    // নাহলে কার্টে যোগ করে সরাসরি চেকআউট পেজে নিয়ে যাবে
    if (addSelectionToCart()) router.push("/checkout");
  };

  const hasVideoSection = product?.landingSections?.some(
    (s) => s.type === "VIDEO" && s.isVisible !== false
  );
  const hasReviewSectionConfigured = product?.landingSections?.some(
    (section) => String(section.type || "").toUpperCase() === "REVIEWS"
  );
  const orderFormSection = product?.landingSections?.find(
    (section) =>
      String(section.type || "").toUpperCase() === "ORDER_FORM" &&
      section.isVisible !== false &&
      section.visible !== false
  );
  const landingFormHeading =
    orderFormSection?.content?.title ||
    orderFormSection?.data?.title ||
    t(
      "সরাসরি অর্ডার করতে নিচের ফর্মটি পূরণ করুন",
      "Fill in the form below to place your order"
    );
  const landingOrderFormTheme = getSectionStyleProps(
    orderFormSection?.content || orderFormSection?.data || {}
  );
  const hasHiddenOrderForm = product?.landingSections?.some(
    (section) =>
      String(section.type || "").toUpperCase() === "ORDER_FORM" &&
      (section.isVisible === false || section.visible === false)
  );

  // ========================================================
  // ফোকাসড ল্যান্ডিং পেজ মোড (/p/[slug]) — হেডার/ফুটার ছাড়া
  // ========================================================
  if (focusedMode) {
    return (
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* উপরে ছোট ব্র্যান্ড বার */}
        <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-gray-200 shadow-xs">
          <Link href="/" className="text-lg font-bold text-orange-600">
            {settings?.siteName || "asokini.com"}
          </Link>
          <span className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            {t("১০০% ক্যাশ অন ডেলিভারি", "100% cash on delivery")}
            <LanguageToggle />
          </span>
        </div>

        {/* ল্যান্ডিং সেকশনগুলো */}
        {product.landingSections?.length > 0 ? (
          <ProductLandingRenderer
            sections={product.landingSections}
            productId={product.id}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center space-y-4">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              {product.name}
            </h1>
            {product.shortDesc && (
              <p className="text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
                {product.shortDesc}
              </p>
            )}
          </div>
        )}

        {/* একদম নিচে ভ্যারিয়েন্ট + পরিমাণ সিলেক্টর ও ১-স্টেপ COD অর্ডার ফর্ম */}
        <section
          id="landing-order-form"
          className={`scroll-mt-6 space-y-5 rounded-2xl border border-current/10 p-3 sm:p-4 ${landingOrderFormTheme.className}`}
          style={landingOrderFormTheme.style}
        >
          <div className="bg-white rounded-2xl border border-orange-200 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  {product.name}
                </h2>
                <div className="flex items-baseline gap-2 mt-1" aria-live="polite">
                  <span className="text-xl font-bold text-orange-600">
                    {formatPrice(effectivePrice, language)}
                  </span>
                  {salePrice && salePrice < basePrice && (
                    <span className="text-sm text-gray-400 line-through">
                      {formatPrice(basePrice, language)}
                    </span>
                  )}
                  <span className="text-xs text-gray-600">{t("প্রতি পিস", "per item")}</span>
                </div>
              </div>
            </div>

            {variantPicker}
            {quantityControls}
          </div>

          <DeliveryEstimate />

          {!hasHiddenOrderForm && (
            <CheckoutForm
              customItems={[directOrderItem]}
              orderUnavailableMessage={orderUnavailableMessage}
              settings={settings}
              clearCartOnSuccess={false}
              heading={
                orderFormSection?.content?.title ||
                orderFormSection?.data?.title ||
                t(
                  "অর্ডার করতে নিচের ফর্মটি পূরণ করুন",
                  "Fill in the form below to place your order"
                )
              }
            />
          )}
        </section>
      </div>
    );
  }

  // ========================================================
  // স্ট্যান্ডার্ড প্রোডাক্ট ডিটেইলস পেজ (/products/[slug])
  // ========================================================
  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-10">
      {/* উপরের প্রোডাক্ট গ্যালারি ও ইনফো */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 shadow-xs">
        {/* বাম পাশে ইমেজ গ্যালারি */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-gray-100 border border-gray-100">
            <Image
              src={optimizeCloudinaryUrl(selectedImage, 900)}
              alt={product.name}
              fill
              loading="eager"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            {discountPercent > 0 && (
              <span className="absolute top-3 left-3 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow">
                -{formatDigits(discountPercent)}% {t("ছাড়", "off")}
              </span>
            )}
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setImageIndex((selectedImageIndex + 1) % images.length)}
                aria-label={t("পরের ছবি দেখুন", "Show next image")}
                className="group absolute inset-0 flex cursor-pointer items-end justify-end p-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange-600"
              >
                <span className="grid size-9 place-items-center rounded-full bg-white/90 text-gray-900 shadow-sm group-hover:bg-white">
                  <ChevronRight aria-hidden="true" className="size-5" />
                </span>
              </button>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => setImageIndex(idx)}
                  aria-pressed={selectedImageIndex === idx}
                  className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                    selectedImageIndex === idx
                      ? "border-orange-500"
                      : "border-gray-200 opacity-75 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={optimizeCloudinaryUrl(img.url, 200)}
                    alt={`${product.name} ${t("ছবি", "image")} ${idx + 1}`}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ডান পাশে প্রোডাক্ট ডিটেইলস ও বাটন */}
        <div className="lg:col-span-6 flex flex-col space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {product.category && (
              <Link
                href={`/category/${product.category.slug}`}
                className="text-xs font-semibold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-md hover:bg-orange-100"
              >
                {product.category.name}
              </Link>
            )}
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-md ${stockBadge.className}`}>
              {t(stockBadge.label, stockLabelEn)}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 leading-snug">
            {product.name}
          </h1>

          {/* প্রাইস */}
          <div className="flex items-baseline gap-3" aria-live="polite">
            <span className="text-2xl sm:text-3xl font-bold text-orange-600">
              {formatPrice(effectivePrice, language)}
            </span>
            {salePrice && salePrice < basePrice && (
              <span className="text-base text-gray-400 line-through">
                {formatPrice(basePrice, language)}
              </span>
            )}
            <span className="text-sm text-gray-600">{t("প্রতি পিস", "per item")}</span>
          </div>

          {product.shortDesc && (
            <p className="text-sm text-gray-600 leading-relaxed">
              {product.shortDesc}
            </p>
          )}

          {variantPicker}

          {quantityControls}

          {/* অ্যাকশন বাটন */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
            <button
              type="button"
              disabled={cannotOrder}
              onClick={handleOrderNow}
              className="h-12 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white font-bold text-sm sm:text-base rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Zap className="w-4 h-4" />
              <span>
                {isOutOfStock
                  ? orderUnavailableMessage
                  : t("এখনই অর্ডার করুন (COD)", "Order now (COD)")}
              </span>
            </button>

            <button
              type="button"
              disabled={cannotOrder}
              onClick={handleAddToCart}
              className="h-12 bg-gray-900 hover:bg-gray-800 disabled:bg-gray-300 text-white font-bold text-sm sm:text-base rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>{t("কার্টে যোগ করুন", "Add to cart")}</span>
            </button>
          </div>

          {/* ডেলিভারি তথ্য বক্স */}
          <div className="mt-auto pt-4 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-gray-600">
            <div className="flex items-center gap-2 bg-gray-50 p-3 rounded-xl">
              <Truck className="w-4 h-4 text-orange-600 shrink-0" />
              <span>
                {t("ঢাকায়", "Dhaka")} {formatPrice(settings?.deliveryChargeDhaka ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeDhaka, language)},{" "}
                {t("ঢাকার বাইরে", "outside Dhaka")}{" "}
                {formatPrice(settings?.deliveryChargeOutside ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeOutside, language)}
              </span>
            </div>
            <div className="flex items-center gap-2 bg-gray-50 p-3 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t("পণ্য হাতে পেয়ে যাচাই করে টাকা দিন", "Pay after receiving and checking your order")}</span>
            </div>
            <DeliveryEstimate />
          </div>
        </div>
      </div>

      {/* প্রোডাক্টের নিজস্ব videoUrl থাকলে (আলাদা VIDEO ব্লক না থাকলে) */}
      {product.videoUrl && !hasVideoSection && (
        <VideoFacade content={{ youtubeUrl: product.videoUrl }} />
      )}

      {/* অ্যাডমিন ল্যান্ডিং পেজ চালু করলে মাল্টি-সেকশন ও ১-স্টেপ COD ফর্ম */}
      {product.landingEnabled && (
        <>
          <ProductLandingRenderer
            sections={product.landingSections || []}
            productId={product.id}
          />

          {!hasHiddenOrderForm && (
            <section
              id="landing-order-form"
              className={`scroll-mt-20 rounded-2xl border border-current/10 p-3 sm:p-4 ${landingOrderFormTheme.className}`}
              style={landingOrderFormTheme.style}
            >
              <div className="mb-4 space-y-3 rounded-xl bg-white p-4">
                {variantPicker}
                {quantityControls}
              </div>
              <CheckoutForm
                customItems={[directOrderItem]}
                orderUnavailableMessage={orderUnavailableMessage}
                settings={settings}
                clearCartOnSuccess={false}
                heading={landingFormHeading}
              />
            </section>
          )}
        </>
      )}

      {/* ল্যান্ডিং সেকশনে REVIEWS ব্লক না থাকলে নিচে রিভিউ দেখাবে */}
      {(!product.landingEnabled || !hasReviewSectionConfigured) &&
        <ProductReviewsSection productId={product.id} />}
    </div>
  );
}
