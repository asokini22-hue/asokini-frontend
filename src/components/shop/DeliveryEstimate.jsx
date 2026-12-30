"use client";

import { useMemo } from "react";
import { CalendarDays } from "lucide-react";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { toBanglaDigits } from "@/lib/utils";

// Node and browsers ship different Bengali month spellings in their locale data.
const months = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

function addDays(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function formatDate(date, language) {
  if (language === "bn") return toBanglaDigits(date.getUTCDate()) + " " + months[date.getUTCMonth()];
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

function getDeliveryDates(language) {
  const dateParts = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "numeric",
    timeZone: "Asia/Dhaka",
    year: "numeric",
  }).formatToParts(new Date());
  const parts = Object.fromEntries(
    dateParts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)])
  );
  const today = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12));
  const formatRange = (startDays, endDays) =>
    `${formatDate(addDays(today, startDays), language)} – ${formatDate(
      addDays(today, endDays),
      language
    )}`;

  return {
    dhaka: formatRange(2, 3),
    outside: formatRange(3, 5),
  };
}

export default function DeliveryEstimate() {
  const { t, language } = useLanguage();
  const deliveryDates = useMemo(() => getDeliveryDates(language), [language]);

  return (
    <div
      className="flex items-start gap-2.5 rounded-xl border border-orange-100 bg-orange-50/60 p-3 text-sm leading-relaxed text-gray-700 sm:p-4"
      aria-live="polite"
    >
      <CalendarDays className="mt-0.5 size-5 shrink-0 text-orange-600" />
      <div className="min-w-0">
        <p className="mb-1 font-bold text-gray-900 sm:text-base">
          {t("আজ অর্ডার করলে সম্ভাব্য ডেলিভারি", "Estimated delivery if you order today")}
        </p>
        <p>
          {t("ঢাকায়:", "Dhaka:")}{" "}
          <span className="font-medium">
            {deliveryDates.dhaka}
          </span>
        </p>
        <p>
          {t("ঢাকার বাইরে:", "Outside Dhaka:")}{" "}
          <span className="font-medium">
            {deliveryDates.outside}
          </span>
        </p>
      </div>
    </div>
  );
}
