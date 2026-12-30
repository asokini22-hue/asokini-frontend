"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  PackageSearch,
  Clock,
  CheckCircle2,
  Truck,
  XCircle,
  Trash2,
  Loader2,
  History,
} from "lucide-react";
import { getOrderHistory, removeOrderFromHistory, saveOrderToHistory } from "@/lib/orderHistory";
import { toBanglaDigits } from "@/lib/utils";
import { courierBadge } from "@/lib/courierStatus";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { trackOrder } from "@/services/order.service";

const STATUS_MAP = {
  PENDING: { label: "পেন্ডিং (অপেক্ষমাণ)", englishLabel: "Pending", color: "bg-amber-100 text-amber-800", icon: Clock },
  CONFIRMED: { label: "কনফার্মড", englishLabel: "Confirmed", color: "bg-blue-100 text-blue-800", icon: CheckCircle2 },
  PACKAGING: { label: "প্যাকেজিং চলছে", englishLabel: "Being packaged", color: "bg-indigo-100 text-indigo-800", icon: PackageSearch },
  SHIPPED: { label: "কুরিয়ারে পাঠানো হয়েছে", englishLabel: "Shipped", color: "bg-purple-100 text-purple-800", icon: Truck },
  DELIVERED: { label: "ডেলিভারি সম্পন্ন", englishLabel: "Delivered", color: "bg-emerald-100 text-emerald-800", icon: CheckCircle2 },
  CANCELLED: { label: "বাতিল করা হয়েছে", englishLabel: "Cancelled", color: "bg-red-100 text-red-800", icon: XCircle },
  RETURNED: { label: "রিটার্ন হয়েছে", englishLabel: "Returned", color: "bg-gray-200 text-gray-800", icon: XCircle },
};

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<Loader2 className="mx-auto my-10 animate-spin" />}>
      <TrackOrderLink />
    </Suspense>
  );
}

function TrackOrderLink() {
  const orderNumber = useSearchParams().get("orderNumber") || "";
  return <TrackingForm key={orderNumber} initialOrderNumber={orderNumber} />;
}

function TrackingForm({ initialOrderNumber }) {
  const { t, language } = useLanguage();
  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [trackedOrder, setTrackedOrder] = useState(null);
  const [lookup, setLookup] = useState(null);
  const shipped = trackedOrder?.status === "SHIPPED";
  useEffect(() => {
    if (!shipped || !lookup) return;
    let active = true;
    let pending = false;
    const timer = setInterval(async () => {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const result = await trackOrder(lookup);
        if (active && result?.success) setTrackedOrder(result.data);
      } catch (err) {
        // Keep the last verified result during a temporary outage.
        if ([400, 404, 429].includes(err.status)) clearInterval(timer);
      } finally {
        pending = false;
      }
    }, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [lookup, shipped]);
  const { data: history = [], refetch: refreshHistory } = useQuery({
    queryKey: ["local-order-history"],
    queryFn: getOrderHistory,
    staleTime: 0,
  });

  const fetchOrderStatus = async (targetOrderNo, targetPhone) => {
    if (loading) return;
    setError("");
    setTrackedOrder(null);
    if (!targetPhone?.trim()) {
      setError(t("অর্ডারের মোবাইল নম্বর দিন।", "Enter the mobile number used for this order."));
      return;
    }
    setLoading(true);

    try {
      const request = {
        orderNumber: targetOrderNo.trim(),
        phone: targetPhone.trim(),
      };
      const result = await trackOrder(request);

      if (!result?.success) {
        setError(result?.message || t("অর্ডার খুঁজে পাওয়া যায়নি।", "Order not found."));
        return;
      }

      setLookup(request);
      setTrackedOrder(result.data);
      if (getOrderHistory().some((item) => item.orderNumber === result.data.orderNumber)) {
        saveOrderToHistory({ ...result.data, phone: targetPhone.trim() });
        refreshHistory();
      }
    } catch (err) {
      setError(err.status === 404
        ? t("অর্ডার নম্বর ও মোবাইল নম্বর মেলেনি।", "Check your order number and mobile number.")
        : err.status === 400
          ? t("সঠিক অর্ডার নম্বর ও ১১ ডিজিটের মোবাইল নম্বর দিন।", "Enter a valid order number and 11-digit mobile number.")
          : err.status === 429
            ? t("কিছুক্ষণ পর আবার চেষ্টা করুন।", "Please wait before trying again.")
            : t("এখন অর্ডার ট্র্যাক করা যাচ্ছে না। পরে আবার চেষ্টা করুন।", "Tracking is unavailable. Please try again later."));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!orderNumber.trim() || !phone.trim()) {
      setError(t("অর্ডার নম্বর এবং মোবাইল নম্বর দুটিই দিন।", "Enter both your order number and mobile number."));
      return;
    }
    fetchOrderStatus(orderNumber, phone);
  };

  const handleHistoryClick = (item) => {
    if (loading) return;
    setOrderNumber(item.orderNumber);
    setPhone(item.phone || "");
    fetchOrderStatus(item.orderNumber, item.phone);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRemoveHistory = (e, targetOrderNo) => {
    e.stopPropagation();
    removeOrderFromHistory(targetOrderNo);
    refreshHistory();
  };

  const statusInfo = trackedOrder
    ? STATUS_MAP[trackedOrder.status] || STATUS_MAP.PENDING
    : null;
  const StatusIcon = statusInfo?.icon;
  const progress = shipped && trackedOrder.courierStatus ? courierBadge(trackedOrder.courierStatus) : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12 space-y-8">
      {/* হেডার ও ট্র্যাকিং ফর্ম */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-8 shadow-xs">
        <div className="flex items-center gap-2.5 mb-2">
          <PackageSearch className="w-6 h-6 text-orange-600" />
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {t("অর্ডার ট্র্যাক করুন", "Track your order")}
          </h1>
        </div>
        <p className="text-sm text-gray-600 mb-6">
          {t(
            "আপনার অর্ডার নম্বর এবং মোবাইল নম্বর দিয়ে অর্ডারের বর্তমান অবস্থা জানুন।",
            "Enter your order number and mobile number to see its current status."
          )}
        </p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder={t("অর্ডার নম্বর (যেমন: #1001)", "Order number (e.g. #1001)")}
            className="h-11 px-3.5 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500 text-sm"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t("মোবাইল নম্বর (01XXXXXXXXX)", "Mobile number (01XXXXXXXXX)")}
            className="h-11 px-3.5 rounded-xl border border-gray-300 focus:outline-none focus:border-orange-500 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="h-11 px-5 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t("ট্র্যাক করুন", "Track")}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* লাইভ অর্ডার রেজাল্ট */}
        {trackedOrder && (
          <div className="mt-6 pt-6 border-t border-gray-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-gray-500">{t("অর্ডার নম্বর", "Order number")}</p>
                <p className="text-lg font-bold text-gray-900">
                  {trackedOrder.orderNumber}
                </p>
              </div>
              <span
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${progress?.className || statusInfo.color}`}
              >
                {StatusIcon && <StatusIcon className="w-4 h-4" />}
                {progress ? t(progress.label, progress.englishLabel) : t(statusInfo.label, statusInfo.englishLabel)}
              </span>
            </div>

            {(trackedOrder.courierName || trackedOrder.trackingCode) && (
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100 text-sm text-blue-900 flex flex-wrap gap-x-6 gap-y-1">
                {trackedOrder.courierName && (
                  <span>
                    <strong>{t("কুরিয়ার:", "Courier:")}</strong> {trackedOrder.courierName}
                  </span>
                )}
                {trackedOrder.trackingCode && (
                  <span>
                    <strong>{t("ট্র্যাকিং কোড:", "Tracking code:")}</strong> {trackedOrder.trackingCode}
                  </span>
                )}
                {trackedOrder.courierCheckedAt && (shipped || trackedOrder.status === "DELIVERED") && (
                  <span className="w-full text-xs">
                    {t("কুরিয়ারের সর্বশেষ আপডেট", "Last courier update")} · {" "}
                    {new Date(trackedOrder.courierCheckedAt).toLocaleString(language === "bn" ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka" })}
                  </span>
                )}
              </div>
            )}

            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800">
                {t("অর্ডারকৃত পণ্যসমূহ:", "Ordered products:")}
              </p>
              <ul className="divide-y divide-gray-100 border border-gray-100 rounded-xl bg-gray-50/70">
                {trackedOrder.items?.map((item) => (
                  <li
                    key={item.id}
                    className="px-3.5 py-2.5 flex items-center justify-between text-sm"
                  >
                    <div>
                      <span className="font-medium text-gray-900">
                        {item.productName}
                      </span>
                      {item.variantName && (
                        <span className="text-xs text-gray-500 ml-1.5">
                          ({item.variantName})
                        </span>
                      )}
                      <span className="text-xs text-gray-500 ml-2">
                        × {formatDigits(item.quantity)}
                      </span>
                    </div>
                    <span className="font-semibold text-gray-900">
                      ৳{formatDigits(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col items-end text-sm space-y-1 pt-2">
              <p className="text-gray-600">
                {t("সাবটোটাল:", "Subtotal:")} ৳{formatDigits(trackedOrder.subtotal)}
              </p>
              {trackedOrder.discount > 0 && (
                <p className="font-semibold text-emerald-700">
                  {t("ছাড়", "Discount")} −৳{formatDigits(trackedOrder.discount)}
                </p>
              )}
              <p className="text-gray-600">
                {t("ডেলিভারি চার্জ:", "Delivery charge:")} ৳{formatDigits(trackedOrder.deliveryCharge)}
              </p>
              <p className="text-base font-bold text-orange-600">
                {t("সর্বমোট (COD):", "Total (COD):")} ৳{formatDigits(trackedOrder.total)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* অটোমেটিক সেভ করা অর্ডার হিস্ট্রি */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-orange-600" />
            <h2 className="text-lg font-bold text-gray-900">
              {t("আপনার সাম্প্রতিক অর্ডারসমূহ", "Recent orders")} ({formatDigits(history.length)})
            </h2>
          </div>

          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.orderNumber}
                onClick={() => handleHistoryClick(item)}
                className="p-4 rounded-xl border border-gray-200 hover:border-orange-400 hover:bg-orange-50/40 cursor-pointer transition-all flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-900 text-sm">
                      {item.orderNumber}
                    </span>
                    <span className="text-xs text-gray-500">
                      • {new Date(item.createdAt).toLocaleDateString(language === "en" ? "en-GB" : "bn-BD")}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1 truncate">
                    {item.firstProductName}
                    {item.itemCount > 1 &&
                      ` (+ ${
                        language === "en"
                          ? `${formatDigits(item.itemCount - 1)} more`
                          : `আরও ${formatDigits(item.itemCount - 1)} টি`
                      })`}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-bold text-orange-600">
                      ৳{formatDigits(item.total)}
                    </p>
                    <p className="text-[11px] text-orange-600 font-medium">
                      {t("স্ট্যাটাস দেখুন", "View status")} →
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleRemoveHistory(e, item.orderNumber)}
                    aria-label={t("হিস্ট্রি থেকে মুছুন", "Remove from history")}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
