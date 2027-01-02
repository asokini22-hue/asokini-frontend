"use client";

import { useEffect, useRef, useState } from "react";
import ProductHighlights from "./ProductHighlights";
import CampaignBanner from "./CampaignBanner";
import { useCampaignProduct } from "@/hooks/useCampaign";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Zap, Plus, Minus, Truck, ShieldCheck, ChevronRight, Phone, Star, Tag } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import ProductLandingRenderer from "@/components/landing/ProductLandingRenderer";
import { getSectionStyleProps } from "@/lib/sectionThemes";
import { normalizeVariantSizes } from "@/lib/productVariants";
import { heaterModels, ROOM_HEATER_SLUG } from "@/lib/roomHeater";
import { hasFreeDelivery } from "@/lib/productDelivery";
import { trackEcommerce } from "@/lib/analytics";
import CheckoutForm from "@/components/shop/CheckoutForm";
import ProductReviewsSection from "@/components/shop/ProductReviewsSection";
import ProductVariantPicker, { HeaterModelPicker } from "@/components/shop/ProductVariantPicker";
import DeliveryEstimate from "@/components/shop/DeliveryEstimate";
import VideoFacade from "@/components/landing/VideoFacade";
import {
  DEFAULT_DELIVERY_CHARGES,
  formatPrice,
  getStockBadge,
  toBanglaDigits,
  optimizeCloudinaryUrl,
} from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";
import LanguageToggle from "@/components/shared/LanguageToggle";

const purchaseActionClasses =
  "group cursor-pointer text-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition motion-safe:duration-200 motion-safe:not-disabled:hover:-translate-y-0.5 motion-safe:not-disabled:hover:shadow-md motion-safe:focus-visible:-translate-y-0.5 motion-safe:not-disabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-gray-200 disabled:bg-none disabled:text-gray-600 disabled:shadow-none";

const airPumpOptions = [
  { id: "digital", label: "Digital", labelBn: "ডিজিটাল", price: 1850 },
  { id: "analog", label: "Analog", labelBn: "অ্যানালগ", price: 1750 },
];

export default function ProductDetailClient({
  product: sourceProduct,
  settings,
  initialVariantId,
  focusedMode = false,
}) {
  const product = useCampaignProduct(sourceProduct);
  const router = useRouter();
  const { t, language } = useLanguage();
  const addItem = useCartStore((state) => state.addItem);
  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);

  const images = product?.images?.length
    ? [...product.images].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    : [{ url: "/placeholder.png" }];
  const [imageIndex, setImageIndex] = useState(null);

  const isHeater = product.slug === ROOM_HEATER_SLUG;
  const variants = isHeater ? heaterModels(product) : normalizeVariantSizes(product?.variants || []);
  const hasVariants = Boolean(product.variants?.length);

  // Keep the shopper's selected size even when its campaign ends.
  const [selectedVariantId, setSelectedVariantId] = useState(() =>
    initialVariantId || variants.find(v => v.campaignActive && (v.stock > 0 || product.allowPreorder))?.id);
  const [selectedPumpType, setSelectedPumpType] = useState(() =>
    variants.find(v => v.campaignActive && v.stock > 0)?.name?.toLowerCase() === "digital" ? "digital" : "analog");
  const isAirPumpPage = !focusedMode && product.slug === "car-air-pump";
  const pumpOptions = isAirPumpPage
    ? airPumpOptions.map((option) => ({
        ...option,
        variant: variants.find((variant) => variant.name?.trim().toLowerCase() === option.id),
      }))
    : [];
  const selectedPumpOption = pumpOptions.find((option) => option.id === selectedPumpType);
  const selectedVariant = isAirPumpPage
    ? selectedPumpOption?.variant
    : variants.find((variant) => (variant.id ?? variant.name) === selectedVariantId)
      ?? variants.find((variant) => variant.stock > 0)
      ?? variants[0];
  const variantIndex = images.findIndex((image) => image.url === selectedVariant?.imageUrl);
  const defaultIndex = variantIndex >= 0
    ? variantIndex
    : Math.max(0, images.findIndex((image) => image.isPrimary));
  const selectedImageIndex = images[imageIndex] ? imageIndex : defaultIndex;
  const selectedImage = images[selectedImageIndex].url;
  const [requestedQuantity, setQuantity] = useState(1);

  // The existing product can still be sold as Analog while it has no variant records.
  const useBaseAnalog = selectedPumpOption?.id === "analog" && !hasVariants &&
    (product.campaignActive || Number(product.salePrice ?? product.basePrice) === selectedPumpOption.price);
  const pumpOptionUnavailable = isAirPumpPage && !selectedVariant && !useBaseAnalog;
  const modelUnavailable = pumpOptionUnavailable || selectedVariant?.previewOnly;

  // দাম ও ডিসকাউন্ট হিসাব
  const basePrice = hasVariants || isHeater ? selectedVariant?.price : product?.basePrice;
  const salePrice = hasVariants || isHeater ? selectedVariant?.salePrice : product?.salePrice;
  const effectivePrice = pumpOptionUnavailable
    ? selectedPumpOption.price
    : salePrice ?? basePrice ?? 0;
  const savings = Number(basePrice) - Number(effectivePrice);
  const banner = !modelUnavailable && (selectedVariant ?? product).campaignActive
    ? <CampaignBanner campaign={product.campaign} regular={basePrice} price={effectivePrice} />
    : null;
  const viewedProductId = useRef(null);
  const productId = product.id;
  const productName = product.name;
  const variantName = selectedVariant?.name;

  useEffect(() => {
    if (viewedProductId.current === productId) return;
    viewedProductId.current = productId;
    trackEcommerce("view_item", [{ productId, name: productName, variantName, price: effectivePrice }]);
  }, [effectivePrice, productId, productName, variantName]);

  const availableStock = hasVariants ? selectedVariant?.stock ?? 0 : product?.stock ?? 0;
  const isOutOfStock = modelUnavailable ||
    (!product.allowPreorder && (hasVariants ? availableStock <= 0 : product.stockStatus === "OUT_OF_STOCK"));
  const orderUnavailableMessage = modelUnavailable
    ? t("এই ধরনটি এখন অর্ডার করা যাবে না", "This model is currently unavailable")
    : isOutOfStock ? t("স্টক নেই", "Out of stock") : null;
  const cannotOrder = Boolean(orderUnavailableMessage);
  const maxQuantity = product.allowPreorder ? 50 : Math.max(1, Math.min(50, availableStock));
  const quantity = Math.min(requestedQuantity, maxQuantity);
  const itemsTotal = effectivePrice * quantity;
  const selectVariant = (id) => {
    setImageIndex(null);
    setSelectedVariantId(id);
  };
  const variantPicker = isHeater ? (
    <HeaterModelPicker
      models={variants}
      selected={selectedVariant}
      onSelect={selectVariant}
      allowPreorder={product.allowPreorder}
    />
  ) : isAirPumpPage ? (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-gray-800">
        {t("মডেল বেছে নিন", "Choose model")}
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {pumpOptions.map(({ id, labelBn, label, price, variant }) => {
          const selected = selectedPumpType === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              onClick={() => { setImageIndex(null); setSelectedPumpType(id); }}
              className={`flex min-h-11 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-xl border px-3 py-2 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${selected ? "border-orange-500 bg-orange-100 text-orange-900" : "border-gray-300 bg-white text-gray-800 hover:border-orange-400"}`}
            >
              <span>{t(labelBn, label)}</span>
              <span>{formatPrice(id === "analog" && !hasVariants && product.campaignActive ? product.salePrice : variant?.salePrice ?? variant?.price ?? price, language)}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  ) : (
    <ProductVariantPicker
      glass={product.slug === "double-layer-tea-infuser-bottle"}
      variants={variants}
      selected={selectedVariant}
      onSelect={selectVariant}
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

  // ১-স্টেপ ল্যান্ডিং COD ফর্মের জন্য সিলেক্টেড আইটেম
  const directOrderItem = {
    productId: product.id,
    variantId: selectedVariant?.id || null,
    slug: product.slug,
    name: product.name,
    variantName: selectedVariant?.name || null,
    image: variantIndex >= 0 ? images[variantIndex].url : selectedImage,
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
    if (addSelectionToCart()) {
      useCartStore.getState().closeCart();
      router.push("/checkout");
    }
  };

  const hasVideoSection = product?.landingSections?.some(
    (s) => s.type === "VIDEO" && s.isVisible !== false
  );
  const reviewSections = product.landingEnabled && product.landingSections?.filter(
    (section) => String(section.type || "").toUpperCase() === "REVIEWS"
  );
  const showDefaultReviews = !reviewSections?.length;
  const canLinkReviews = showDefaultReviews || reviewSections.some(
    (section) => section.isVisible !== false && section.visible !== false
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
            <ProductHighlights description={product.shortDesc} />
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
                {!banner && <div className="flex items-baseline gap-2 mt-1" aria-live="polite">
                  <span className="text-xl font-bold text-orange-600">
                    {formatPrice(effectivePrice, language)}
                  </span>
                  {salePrice && salePrice < basePrice && (
                    <span className="text-sm text-gray-400 line-through">
                      {formatPrice(basePrice, language)}
                    </span>
                  )}
                  <span className="text-xs text-gray-600">{t("প্রতি পিস", "per item")}</span>
                </div>}
              </div>
            </div>

            {banner}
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
  const hotline = settings?.phone || "01339909035";
  const approvedReviews = (product.reviews ?? []).filter(
    (review) => review.isApproved !== false && Number(review.rating) >= 1 && Number(review.rating) <= 5
  );
  const reviewCount = approvedReviews.length;
  const averageRating = reviewCount
    ? (approvedReviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviewCount).toFixed(1)
    : null;
  const reviewsId = "product-reviews";
  const hasDescription = Boolean(product.shortDesc?.trim());
  const deliveryInfo = (
    <div className="order-last space-y-3 text-sm text-gray-700">
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[13px]">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-orange-600 shrink-0" />
          {hasFreeDelivery(product) ? (
            <span className="font-semibold text-emerald-700">{t("ফ্রি ডেলিভারি", "Free delivery")}</span>
          ) : (
            <span>
              {t("ঢাকায়", "Dhaka")} {formatPrice(settings?.deliveryChargeDhaka ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeDhaka, language)},{" "}
              {t("ঢাকার বাইরে", "outside Dhaka")}{" "}
              {formatPrice(settings?.deliveryChargeOutside ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeOutside, language)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{t("পণ্য দেখে টাকা দিন", "Check your order before paying")}</span>
        </div>
      </div>
      <DeliveryEstimate />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-8">
      {/* উপরের প্রোডাক্ট গ্যালারি ও ইনফো */}
      <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-3 shadow-xs sm:space-y-5 sm:p-6">
        <nav
          aria-label={t("পেজের অবস্থান", "Breadcrumb")}
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-600"
        >
          <Link href="/" className="hover:text-orange-700">{t("হোম", "Home")}</Link>
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-gray-400" />
          {product.category ? (
            <Link href={`/category/${product.category.slug}`} className="hover:text-orange-700">
              {product.category.name}
            </Link>
          ) : (
            <Link href="/products" className="hover:text-orange-700">{t("সব পণ্য", "Products")}</Link>
          )}
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-gray-400" />
          <span aria-current="page" className="min-w-0 flex-1 truncate font-semibold text-gray-800">{product.name}</span>
        </nav>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:gap-8">
          {/* বাম পাশে ইমেজ গ্যালারি */}
          <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-3">
            <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-gray-100 bg-gray-50">
              <Image
                src={optimizeCloudinaryUrl(selectedImage, 900)}
                alt={product.name}
                fill
                loading="eager"
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-contain"
              />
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
              <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={img.id || idx}
                    type="button"
                    onClick={() => setImageIndex(idx)}
                    aria-pressed={selectedImageIndex === idx}
                    className={`relative aspect-square w-[min(5rem,calc((100%_-_2rem)/5))] shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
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
            {hasDescription
              ? <ProductHighlights description={product.shortDesc} underGallery />
              : deliveryInfo}
          </div>

          {/* ডান পাশে প্রোডাক্ট ডিটেইলস ও বাটন */}
          <div className="contents lg:sticky lg:top-24 lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
            <h1 className="order-first wrap-anywhere text-xl font-extrabold leading-tight text-gray-950 sm:text-3xl">
              {product.name}
            </h1>

            {(canLinkReviews || product.brand) && (
              <div className="order-first flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-gray-700">
                {canLinkReviews && (
                  <a href={`#${reviewsId}`} className="inline-flex items-center gap-1.5 font-semibold hover:text-orange-700">
                    <Star aria-hidden="true" className={`size-4 text-amber-600 ${reviewCount ? "fill-amber-400" : ""}`} />
                    {averageRating && <span>{formatDigits(averageRating)}/{formatDigits(5)}</span>}
                    <span className="underline decoration-gray-300 underline-offset-3">
                      {t("রিভিউ", "Reviews")} ({formatDigits(reviewCount)})
                    </span>
                  </a>
                )}
                {product.brand && <span>{t("ব্র্যান্ড", "Brand")}: <strong>{product.brand}</strong></span>}
              </div>
            )}

            <div className="order-first space-y-3 border-t border-slate-200 pt-3 lg:pt-5">
              {banner}
              <div className="flex flex-wrap items-center justify-between gap-2" aria-live="polite">
                {!banner && <div className="flex flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-3">
                  <span className="text-3xl font-extrabold text-orange-600 sm:text-4xl">
                    {formatPrice(effectivePrice, language)}
                  </span>
                  {savings > 0 ? (
                    <>
                      <del className="font-medium text-gray-500 sm:text-lg">{formatPrice(basePrice, language)}</del>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-orange-100 px-2 py-1 text-xs font-bold text-orange-800 sm:px-2.5 sm:text-sm">
                        <Tag aria-hidden="true" className="size-4" />
                        {t("সাশ্রয়", "Save")} {formatPrice(savings, language)}
                      </span>
                    </>
                  ) : <span className="text-xs text-gray-600">{t("প্রতি পিস", "per item")}</span>}
                </div>}
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stockBadge.className}`}>
                  {t(stockBadge.label, stockLabelEn)}
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-4 lg:space-y-5">
              {variantPicker}
              {quantityControls}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={cannotOrder}
                  onClick={handleOrderNow}
                  className={`${purchaseActionClasses} flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[#c94706] bg-linear-to-br from-[#d84b00] to-[#ad3500] px-2 py-2 text-center text-sm font-bold outline-[#a33508] sm:min-h-14 sm:gap-2 sm:text-lg`}
                >
                  <Zap aria-hidden="true" className="size-4 shrink-0 motion-safe:group-enabled:animate-[product-action-pop_520ms_ease-out]" />
                  <span>
                    {isOutOfStock
                      ? orderUnavailableMessage
                      : t("এখনই অর্ডার করুন", "Order now")}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={cannotOrder}
                  onClick={handleAddToCart}
                  className={`${purchaseActionClasses} flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-[#487515] bg-linear-to-br from-[#4c7a12] to-[#315b0a] px-2 py-2 text-center text-sm font-bold outline-[#3e510b] sm:min-h-14 sm:gap-2 sm:text-lg`}
                >
                  <ShoppingCart aria-hidden="true" className="size-4 shrink-0 motion-safe:group-enabled:animate-[product-action-pop_520ms_ease-out_130ms]" />
                  <span>{t("কার্টে যোগ করুন", "Add to cart")}</span>
                </button>
              </div>
            </div>

            <a
              href={`tel:${hotline}`}
              className={`${purchaseActionClasses} flex min-h-11 flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl bg-[#c03520] bg-linear-to-br from-[#c03520] to-[#962719] px-3 py-2 text-sm font-semibold outline-[#962719]`}
            >
              <Phone aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-[product-action-pop_520ms_ease-out_260ms]" />
              {t("ফোনে অর্ডার", "Order by phone")}
              <span className="font-bold tabular-nums">{formatDigits(hotline)}</span>
            </a>

            {hasDescription && deliveryInfo}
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
            reviewsId={reviewsId}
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
      {showDefaultReviews && <ProductReviewsSection id={reviewsId} productId={product.id} />}
    </div>
  );
}
