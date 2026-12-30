"use client";

import { useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueries } from "@tanstack/react-query";
import Image from "next/image";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, ShieldCheck, Truck, CheckCircle2 } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { createCodOrder } from "@/services/order.service";
import { BD_DISTRICTS } from "@/lib/districts";
import { getProductBySlug } from "@/services/product.service";
import { hasFreeDelivery } from "@/lib/productDelivery";
import { trackEcommerce } from "@/lib/analytics";
import { dispatchTracking } from "@/lib/trackingQueue";
import { DEFAULT_DELIVERY_CHARGES, formatPrice, toBanglaDigits, optimizeCloudinaryUrl } from "@/lib/utils";
import { generateEventId, getMetaCookies, trackPurchase } from "@/lib/fbpixel";
import { saveOrderToHistory } from "@/lib/orderHistory";
import { useLanguage } from "@/components/shared/LanguageProvider";

const BN_TO_EN_DIGITS = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

// A delivery outside Dhaka city can still be in Dhaka district.
const DELIVERY_OPTIONS = [
  { zone: "DHAKA", label: "ঢাকার ভেতরে", englishLabel: "Inside Dhaka" },
  { zone: "OUTSIDE_DHAKA", label: "ঢাকার বাইরে", englishLabel: "Outside Dhaka" },
];

const normalizeBdPhone = (val) =>
  String(val ?? "")
    .replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d])
    .replace(/[\s\-+]/g, "")
    .replace(/^88/, "");

// ডকুমেন্টেশন §৬(ক) অনুযায়ী Zod ভ্যালিডেশন (বাংলা ডিজিট ও +88 অটো-ক্লিনসহ)
const createCheckoutSchema = (t) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(2, t("আপনার পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)", "Enter your full name (at least 2 characters)"))
      .max(60, t("নাম সর্বোচ্চ ৬০ অক্ষরের হতে হবে", "Name must be 60 characters or fewer")),
    phone: z.preprocess(
      normalizeBdPhone,
      z
        .string()
        .regex(
          /^01[3-9]\d{8}$/,
          t("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)", "Enter a valid 11-digit mobile number (e.g. 017XXXXXXXX)")
        )
    ),
    deliveryZone: z.enum(DELIVERY_OPTIONS.map(({ zone }) => zone), {
      error: t("ডেলিভারি এলাকা নির্বাচন করুন", "Select a delivery area"),
    }),
    district: z.enum(BD_DISTRICTS, { error: t("জেলা নির্বাচন করুন", "Select a district") }),
    area: z.string().trim().min(1, t("থানা বা উপজেলা লিখুন", "Enter your thana or upazila")).max(80),
    address: z
      .string()
      .trim()
      .min(5, t("বাসা/রোড/গ্রামের বিস্তারিত ঠিকানা লিখুন", "Enter your detailed home, road, or village address"))
      .max(250, t("ঠিকানা অনেক বড় হয়ে গেছে", "Address is too long")),
    note: z.string().trim().max(250).optional().or(z.literal("")),
    website: z.string().optional(),
  });

export default function CheckoutForm({
  customItems = null,
  settings = null,
  clearCartOnSuccess = true,
  orderUnavailableMessage = null,
  heading = "অর্ডার কনফার্ম করতে আপনার তথ্য দিন",
}) {
  const router = useRouter();
  const { t, language } = useLanguage();
  const formId = useId();
  const checkoutStarted = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const checkoutSchema = useMemo(() => createCheckoutSchema(t), [t]);

  const cartItems = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);

  // ল্যান্ডিং পেজ থেকে customItems দিলে সেটি, নাহলে কার্টের আইটেম ব্যবহার হবে
  const orderItems = customItems ?? cartItems;
  const productSlugs = [...new Set(orderItems.map((item) => item.slug).filter(Boolean))];
  const deliveryProducts = useQueries({
    queries: productSlugs.map((slug) => ({
      queryKey: ["product", slug],
      queryFn: () => getProductBySlug(slug),
      staleTime: 0,
      gcTime: 0,
    })),
  });
  const checkingDelivery = deliveryProducts.some((query) => query.isPending && query.isFetching);
  const freeDelivery = deliveryProducts.length > 0 &&
    orderItems.every((item) => item.slug) &&
    deliveryProducts.every((query) => hasFreeDelivery(query.data?.data));

  const {
    register,
    setValue,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: "",
      phone: "",
      deliveryZone: "DHAKA",
      district: "ঢাকা",
      area: "",
      address: "",
      note: "",
      website: "",
    },
  });

  const insideDhaka = useWatch({ control, name: "deliveryZone" }) === "DHAKA";
  const dhakaCharge = Number(settings?.deliveryChargeDhaka ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeDhaka);
  const outsideCharge = Number(settings?.deliveryChargeOutside ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeOutside);
  const standardDeliveryCharge = insideDhaka ? dhakaCharge : outsideCharge;
  const deliveryCharge = freeDelivery ? 0 : standardDeliveryCharge;

  const subtotal = orderItems.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );
  const total = subtotal + deliveryCharge;

  const trackCheckoutStart = () => {
    if (checkoutStarted.current || orderUnavailableMessage || orderItems.length === 0) return;
    checkoutStarted.current = true;
    trackEcommerce("begin_checkout", orderItems);
  };

  const onSubmit = async (formData) => {
    if (orderUnavailableMessage || checkingDelivery) return;
    if (orderItems.length === 0) {
      toast.error(t("অর্ডার করার জন্য অন্তত একটি পণ্য যোগ করুন।", "Add at least one product to place an order."));
      return;
    }

    setSubmitting(true);

    try {
      const eventId = generateEventId();
      const { fbp, fbc } = getMetaCookies();
      const sourceUrl =
        typeof window !== "undefined" ? window.location.href : "";

      // ডকুমেন্টেশন §৭(ঙ) অনুযায়ী পেলোড (ক্লায়েন্ট থেকে কোনো দাম যাবে না)
      const payload = {
        customer: {
          name: formData.name,
          phone: formData.phone, // ইতিমধ্যেই normalizeBdPhone দিয়ে ক্লিন করা
          address: formData.address,
          deliveryZone: formData.deliveryZone,
          district: formData.district,
          area: formData.area,
          note: formData.note || "",
        },
        items: orderItems.map((item) => ({
          productId: item.productId,
          variantId: item.variantId || null,
          quantity: Number(item.quantity),
        })),
        tracking: {
          eventId,
          fbp,
          fbc,
          sourceUrl,
        },
        website: formData.website || "", // Honeypot
      };

      const res = await createCodOrder(payload);
      const createdOrder = res?.data;
      const savedItems = Array.isArray(createdOrder?.items) && createdOrder.items.length > 0
        ? createdOrder.items
        : null;

      saveOrderToHistory({
        ...createdOrder,
        phone:
          createdOrder?.customer?.phone ??
          createdOrder?.phone ??
          formData.phone,
        items: savedItems ?? orderItems.map((item) => ({
          productName: item.name,
          quantity: item.quantity,
        })),
      });

      const purchaseValue = Number(createdOrder?.total);
      if (
        createdOrder?.orderNumber &&
        createdOrder.total != null &&
        Number.isFinite(purchaseValue) &&
        purchaseValue >= 0
      ) {
        const items = (savedItems ?? orderItems).map((item) => ({
          item_id: item.productId,
          item_name: item.productName ?? item.name,
          quantity: Number(item.quantity),
          price: Number(item.unitPrice ?? item.price),
        }));

        const itemValue = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const shipping = Number(createdOrder.deliveryCharge ?? Math.max(0, purchaseValue - itemValue));

        // Match the CAPI fallback when the order has no stored Meta event ID.
        const purchaseId = createdOrder.metaEventId || createdOrder.orderNumber;
        dispatchTracking({
          type: "gtm",
          payload: {
            event: "purchase",
            event_id: purchaseId,
            ecommerce: {
              transaction_id: String(createdOrder.orderNumber),
              value: itemValue,
              shipping,
              currency: "BDT",
              items,
            },
          },
        });

        if ((createdOrder.purchaseEventOn ?? settings?.purchaseEventOn) !== "ORDER_CONFIRMED") {
          trackPurchase(
            {
              value: purchaseValue,
              currency: "BDT",
              order_id: createdOrder.orderNumber,
              content_ids: items.map((item) => item.item_id),
              content_type: "product",
              contents: items.map((item) => ({
                id: item.item_id,
                quantity: item.quantity,
                item_price: item.price,
              })),
              num_items: items.reduce((sum, item) => sum + item.quantity, 0),
            },
            purchaseId
          );
        }
      }

      if (clearCartOnSuccess && !customItems) {
        clearCart();
      }

      toast.success(t("আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে!", "Your order has been received successfully!"));

      const query = new URLSearchParams({ orderNumber: createdOrder?.orderNumber || "" });
      for (const field of ["subtotal", "deliveryCharge", "total"]) {
        const amount = createdOrder?.[field];
        if (amount != null && Number.isFinite(Number(amount))) {
          query.set(field, String(amount));
        }
      }

      router.push(`/order-success?${query}`);
    } catch (error) {
      const errorMsg =
        error?.response?.data?.message ||
        error?.message ||
        t("অর্ডার করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।", "Could not place your order. Please try again.");
      toast.error(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmOrderButton = (
    <button
      type="submit"
      form={formId}
      disabled={submitting || checkingDelivery || orderItems.length === 0 || Boolean(orderUnavailableMessage)}
      className="w-full h-12 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white font-bold text-base rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm"
    >
      {submitting ? (
        <>
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>{t("অর্ডার প্রসেস হচ্ছে...", "Processing your order...")}</span>
        </>
      ) : (
        <span>
          {orderUnavailableMessage ?? (checkingDelivery ? (
            t("ডেলিভারি চার্জ যাচাই হচ্ছে…", "Checking delivery charge…")
          ) : (
            <>{t("অর্ডার কনফার্ম করুন", "Confirm order now")} ({formatPrice(total, language)})</>
          ))}
        </span>
      )}
    </button>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* বাম পাশে কাস্টমার ইনফো ফর্ম */}
      <form
        id={formId}
        onFocusCapture={trackCheckoutStart}
        onSubmit={(event) => {
          trackCheckoutStart();
          return handleSubmit(onSubmit)(event);
        }}
        className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs flex flex-col gap-4"
      >
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 pb-3 border-b border-gray-100">
          {heading === "অর্ডার কনফার্ম করতে আপনার তথ্য দিন"
            ? t(heading, "Enter your details to confirm the order")
            : heading}
        </h2>

        {/* Honeypot (মানুষের কাছে লুকানো, বট পূরণ করলে অর্ডার রিজেক্ট) */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          {...register("website")}
          className="hidden"
        />

        {/* নাম */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            {t("আপনার নাম", "Your name")} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            placeholder={t("যেমন: ইমরান হোসেন", "e.g. Imran Hossain")}
            {...register("name")}
            className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
          />
          {errors.name && (
            <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>
          )}
        </div>

        {/* ফোন নম্বর */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            {t("মোবাইল নম্বর", "Mobile number")} <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            inputMode="tel"
            placeholder="017XXXXXXXX"
            {...register("phone")}
            className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
          />
          {errors.phone && (
            <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>
          )}
        </div>

        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-gray-700">
            {t("ডেলিভারি এলাকা", "Delivery area")}
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {DELIVERY_OPTIONS.map(({ zone, label, englishLabel }) => (
              <label key={zone} className="relative flex cursor-pointer">
                <input
                  type="radio"
                  value={zone}
                  {...register("deliveryZone", {
                    onChange: (event) => {
                      const inside = event.target.value === "DHAKA";
                      setValue("district", inside ? "ঢাকা" : "", { shouldValidate: inside });
                    },
                  })}
                  className="peer sr-only"
                />
                <span className="flex min-h-11 w-full items-center justify-center rounded-xl border border-gray-300 px-2 py-2 text-center text-sm font-semibold text-gray-700 peer-checked:border-orange-500 peer-checked:bg-orange-50 peer-checked:text-orange-800 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500 peer-focus-visible:ring-offset-2">
                  {t(label, englishLabel)}
                </span>
              </label>
            ))}
          </div>
          {errors.deliveryZone && (
            <p className="mt-1 text-xs text-red-600">{errors.deliveryZone.message}</p>
          )}
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0 text-sm font-semibold text-gray-700">
            {t("জেলা", "District")} <span className="text-red-500">*</span>
            <select
              {...register("district", {
                onChange: (event) => {
                  if (event.target.value !== "ঢাকা") setValue("deliveryZone", "OUTSIDE_DHAKA");
                },
              })}
              className="mt-1 h-11 w-full rounded-xl border border-gray-300 bg-white px-2 font-normal focus:border-orange-500 focus:outline-none"
            >
              <option value="" disabled>{t("জেলা নির্বাচন করুন", "Select district")}</option>
              {BD_DISTRICTS.map((district) => <option key={district}>{district}</option>)}
            </select>
            {errors.district && <span className="text-xs font-normal text-red-600">{errors.district.message}</span>}
          </label>
          <label className="min-w-0 text-sm font-semibold text-gray-700">
            {t("থানা / উপজেলা", "Thana / Upazila")} <span className="text-red-500">*</span>
            <input
              {...register("area")}
              maxLength={80}
              placeholder={t("থানা বা উপজেলা", "Thana or upazila")}
              className="mt-1 h-11 w-full rounded-xl border border-gray-300 px-3 font-normal focus:border-orange-500 focus:outline-none"
            />
            {errors.area && <span className="text-xs font-normal text-red-600">{errors.area.message}</span>}
          </label>
        </div>

        {/* বিস্তারিত ঠিকানা */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            {t("বিস্তারিত ঠিকানা", "Street or village address")} <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={2}
            maxLength={250}
            placeholder={t("বাসা, রোড, গ্রাম/মহল্লা ও পরিচিত স্থান লিখুন", "House, road, village or neighborhood, nearby landmark")}
            {...register("address")}
            className="w-full p-3.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500 resize-none"
          />
          {errors.address && (
            <p className="text-xs text-red-600 mt-1">
              {errors.address.message}
            </p>
          )}
        </div>

        {/* নোট */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            {t("ডেলিভারি নির্দেশনা", "Delivery instructions")}{" "}
            <span className="text-xs text-gray-400">{t("(ঐচ্ছিক)", "(optional)")}</span>
          </label>
          <input
            type="text"
            maxLength={250}
            placeholder={t("কুরিয়ারের জন্য নির্দেশনা লিখুন", "Add instructions for the courier")}
            {...register("note")}
            className="w-full h-11 px-3.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
          />
        </div>

        {/* পেমেন্ট মেথড ইনফো */}
        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-bold">{t("ক্যাশ অন ডেলিভারি", "Cash on delivery")}</p>
            <p className="text-xs text-emerald-700">
              {t(
                "পণ্য হাতে পেয়ে যাচাই করে ডেলিভারি ম্যানকে টাকা পরিশোধ করবেন।",
                "Pay the delivery person after receiving and checking your order."
              )}
            </p>
          </div>
        </div>

        {/* সাবমিট বাটন */}
        <div className="hidden lg:block">{confirmOrderButton}</div>
      </form>

      {/* ডান পাশে অর্ডার সামারি */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-gray-900 pb-3 border-b border-gray-100">
          {t("অর্ডার সামারি", "Order summary")} (
          {language === "en"
            ? orderItems.reduce((s, i) => s + i.quantity, 0)
            : toBanglaDigits(orderItems.reduce((s, i) => s + i.quantity, 0))}{" "}
          {t("টি পণ্য", "items")})
        </h3>

        <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
          {orderItems.map((item) => (
            <div
              key={`${item.productId}__${item.variantId || "base"}`}
              className="flex items-center gap-3"
            >
              <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                {item.image ? (
                  <Image
                    src={optimizeCloudinaryUrl(item.image, 150)}
                    alt={item.name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-400">
                    No Image
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 line-clamp-1">
                  {item.name}
                </p>
                {item.variantName && (
                  <p className="text-xs text-gray-500">{item.variantName}</p>
                )}
                <p className="text-xs text-gray-600 mt-0.5">
                  {formatPrice(item.price, language)} ×{" "}
                  {language === "en" ? item.quantity : toBanglaDigits(item.quantity)}
                </p>
              </div>
              <span className="text-sm font-bold text-gray-900 shrink-0">
                {formatPrice(item.price * item.quantity, language)}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-200 pt-4 space-y-2 text-sm">
          <div className="flex justify-between text-gray-600">
            <span>{t("পণ্যের মোট দাম", "Items subtotal")}</span>
            <span className="font-semibold text-gray-900">
              {formatPrice(subtotal, language)}
            </span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>
              {t("ডেলিভারি চার্জ", "Delivery charge")} (
              {insideDhaka
                ? t("ঢাকার ভেতরে", "Inside Dhaka")
                : t("ঢাকার বাইরে", "Outside Dhaka")})
            </span>
            <span className="font-semibold text-gray-900" aria-live="polite">
              {checkingDelivery ? "…" : freeDelivery ? t("ফ্রি", "Free") : formatPrice(deliveryCharge, language)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-100">
            <span>{t("সর্বমোট পরিশোধযোগ্য", "Total due")}</span>
            <span className="text-orange-600">{checkingDelivery ? "…" : formatPrice(total, language)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
          <span className="flex items-center gap-1">
            <Truck className="w-4 h-4 text-orange-500" />
            {t("দ্রুত হোম ডেলিভারি", "Fast home delivery")}
          </span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            {t("১০০% নিরাপদ অর্ডার", "100% secure order")}
          </span>
        </div>
        <div className="lg:hidden">{confirmOrderButton}</div>
      </div>
    </div>
  );
}
