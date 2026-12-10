"use client";

import { useLanguage } from "./LanguageProvider";

export default function LanguageToggle({ className = "" }) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t("ভাষা নির্বাচন করুন", "Choose language")}
      className={`inline-flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm ${className}`}
    >
      {[
        ["bn", "BN"],
        ["en", "EN"],
      ].map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => setLanguage(value)}
          aria-pressed={language === value}
          className={`h-6 min-w-10 px-2 text-xs font-bold transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange-800 ${
            language === value
              ? "bg-orange-500 text-white"
              : "text-slate-700 hover:bg-orange-50"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
