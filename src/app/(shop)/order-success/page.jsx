"use client";

import { flushFailedEvents } from "@/lib/trackingQueue";
import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, PackageSearch, ShoppingBag, Copy } from "lucide-react";
import { toast } from "sonner";
import { formatDeliveryCharge, formatPrice } from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";

function OrderSuccessContent() {
  const { t, language } = useLanguage();
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber") || "";
  const subtotal = searchParams.get("subtotal");
  const deliveryCharge = searchParams.get("deliveryCharge");
  const total = searchParams.get("total");

  // The URL only selects a queued order. Purchase amounts come from the API.
  useEffect(() => {
    if (!orderNumber) return;
    flushFailedEvents(orderNumber);
    const timer = window.setTimeout(flushFailedEvents, 1500);
    return () => window.clearTimeout(timer);
  }, [orderNumber]);

  const handleCopy = () => {
    if (!orderNumber) return;
    navigator.clipboard.writeText(orderNumber);
    toast.success(t("অর্ডার নম্বর কপি করা হয়েছে!", "Order number copied!"));
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 text-center shadow-sm">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {t("ধন্যবাদ! আপনার অর্ডারটি সফল হয়েছে", "Thank you! Your order was successful")}
        </h1>
        <p className="text-sm text-gray-600 mb-6 leading-relaxed">
          {t(
            "আমাদের প্রতিনিধি খুব শীঘ্রই আপনার মোবাইল নম্বরে কল করে অর্ডারটি কনফার্ম করবেন।",
            "Our representative will call you shortly to confirm your order."
          )}
        </p>

        {orderNumber && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
            <p className="text-xs text-gray-600 mb-1">
              {t("আপনার অর্ডার নম্বর", "Your order number")}
            </p>
            <div className="flex items-center justify-center gap-2">
              <span className="text-xl font-bold text-orange-600 tracking-wide">
                {orderNumber}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label={t("কপি করুন", "Copy")}
                className="p-1.5 rounded-lg bg-white border border-orange-200 text-orange-600 hover:bg-orange-100"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            {total !== null && (
              <dl className="mt-3 space-y-1.5 text-sm text-gray-800">
                {subtotal !== null && (
                  <div className="flex justify-between gap-3">
                    <dt>{t("পণ্যের মোট দাম", "Items subtotal")}</dt>
                    <dd>{formatPrice(subtotal, language)}</dd>
                  </div>
                )}
                {deliveryCharge !== null && (
                  <div className="flex justify-between gap-3">
                    <dt>{t("ডেলিভারি চার্জ", "Delivery charge")}</dt>
                    <dd>{formatDeliveryCharge(deliveryCharge, language)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3 font-semibold">
                  <dt>{t("মোট পরিশোধযোগ্য (COD)", "Total due (COD)")}</dt>
                  <dd>{formatPrice(total, language)}</dd>
                </div>
              </dl>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href={
              orderNumber
                ? `/track-order?orderNumber=${encodeURIComponent(orderNumber)}`
                : "/track-order"
            }
            className="flex-1 py-2.5 px-4 bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <PackageSearch className="w-4 h-4" />
            <span>{t("অর্ডার ট্র্যাক করুন", "Track order")}</span>
          </Link>

          <Link
            href="/products"
            className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t("আরো শপিং করুন", "Continue shopping")}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-sm text-gray-500" aria-label="Loading" />
      }
    >
      <OrderSuccessContent />
    </Suspense>
  );
}
