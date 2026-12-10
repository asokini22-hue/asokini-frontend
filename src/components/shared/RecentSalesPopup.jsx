"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag, CheckCircle2, X } from "lucide-react";
import { useLiveRecentOrders } from "@/hooks/useSettings";
import { formatTimeAgoBn } from "@/lib/utils";

const SESSION_DISMISS_KEY = "asokini_sales_popup_dismissed";

export default function RecentSalesPopup({ settings }) {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const [visibleItem, setVisibleItem] = useState(null);
  const indexRef = useRef(0);

  const isRestrictedRoute =
    pathname?.startsWith("/admin") || pathname?.startsWith("/checkout");
  const isEnabled = settings?.popupEnabled !== false && !isRestrictedRoute && !dismissed;

  const minSec = Number(settings?.popupIntervalMinSec) || 15;
  const maxSec = Number(settings?.popupIntervalMaxSec) || 20;
  const durationSec = Number(settings?.popupDurationSec) || 5;

  const { data } = useLiveRecentOrders(isEnabled);
  const orders = Array.isArray(data?.data) ? data.data : [];

  useEffect(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem(SESSION_DISMISS_KEY)) {
      setDismissed(true);
    }
  }, []);

  useEffect(() => {
    if (!isEnabled || orders.length === 0) return;

    let showTimer;
    let hideTimer;

    const scheduleNext = (initialDelayMs) => {
      showTimer = setTimeout(() => {
        const current = orders[indexRef.current % orders.length];
        indexRef.current += 1;
        setVisibleItem(current);

        hideTimer = setTimeout(() => {
          setVisibleItem(null);
          const randomGapSec =
            Math.floor(Math.random() * (Math.max(maxSec, minSec) - minSec + 1)) + minSec;
          scheduleNext(randomGapSec * 1000);
        }, durationSec * 1000);
      }, initialDelayMs);
    };

    // পেজ লোডের ৫ সেকেন্ড পর প্রথমবার দেখাবে
    scheduleNext(5000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [isEnabled, orders.length, minSec, maxSec, durationSec]);

  const handleClose = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setVisibleItem(null);
    setDismissed(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(SESSION_DISMISS_KEY, "1");
    }
  };

  if (!isEnabled) return null;

  return (
    <div className="fixed left-3 sm:left-5 bottom-20 md:bottom-5 z-30 max-w-[320px] sm:max-w-sm pointer-events-none">
      <AnimatePresence>
        {visibleItem && (
          <motion.div
            key={`${visibleItem.productSlug}-${visibleItem.createdAt}-${indexRef.current}`}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto relative bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden"
          >
            <Link
              href={`/products/${visibleItem.productSlug}`}
              className="flex items-start gap-3 p-3 pr-8 hover:bg-gray-50/70 transition-colors"
            >
              {/* হালকা সবুজ ব্যাকগ্রাউন্ডে শপিং ব্যাগ */}
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <ShoppingBag className="w-5 h-5" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 mb-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>নতুন অর্ডার</span>
                </div>

                <p className="text-xs sm:text-[13px] text-gray-800 leading-snug">
                  <strong className="font-bold text-gray-900">
                    {visibleItem.firstName} ({visibleItem.district})
                  </strong>{" "}
                  <span className="font-semibold text-gray-900">
                    {visibleItem.productName}
                  </span>{" "}
                  অর্ডার করেছেন
                </p>

                <p className="text-[11px] text-gray-500 mt-1">
                  {formatTimeAgoBn(visibleItem.createdAt)}
                </p>
              </div>
            </Link>

            {/* ক্লোজ বাটন */}
            <button
              type="button"
              onClick={handleClose}
              aria-label="বন্ধ করুন"
              className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-700 rounded-md"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            {/* নিচে কমলা অ্যানিমেটেড টাইমার প্রগ্রেস বার */}
            <motion.div
              initial={{ width: "100%" }}
              animate={{ width: "0%" }}
              transition={{ duration: durationSec, ease: "linear" }}
              className="h-1 bg-orange-500"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}