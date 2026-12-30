"use client";

import { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { formatPrice, toBanglaDigits } from "@/lib/utils";

function Countdown({ endAt, previewAt }) {
  const { t, language } = useLanguage();
  const [time, setTime] = useState(null);
  useEffect(() => {
    if (previewAt != null) return;
    const tick = () => setTime(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [previewAt]);

  const now = previewAt ?? time;
  const seconds = Math.max(0, Math.ceil((Date.parse(endAt) - now) / 1000));
  const units = [
    [Math.floor(seconds / 3600), t("ঘণ্টা", "HRS")],
    [Math.floor(seconds / 60) % 60, t("মিনিট", "MIN")],
    [seconds % 60, t("সেকেন্ড", "SEC")],
  ];
  return (
    <div role="timer" aria-label={t("অফার শেষ হতে বাকি", "Time left")} className="shrink-0 text-center text-[10px] leading-tight font-semibold text-lime-100">
      <p className="mb-1">{t("শেষ হতে বাকি", "Ends in")}</p>
      <div className="flex gap-1.5">
        {units.map(([value, label]) => (
          <span key={label} className="relative after:absolute after:top-0 after:-right-1.5 after:text-sm after:content-[':'] last:after:hidden">
            <b className="mb-1 block min-w-7 rounded-md bg-amber-50 px-1 py-0.5 text-[17px] leading-5 font-black text-green-900 tabular-nums">
              {now === null ? "––" : language === "bn" ? toBanglaDigits(String(value).padStart(2, "0")) : String(value).padStart(2, "0")}
            </b>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function CampaignBanner({ campaign, regular, price, previewAt }) {
  const { t, language } = useLanguage();
  if (!campaign || !(regular > price && price > 0)) return null;
  const percent = Math.min(99, Math.round((regular - price) * 100 / regular));
  const money = amount => formatPrice(amount, language);
  return (
    <div className="@container overflow-hidden rounded-2xl border border-amber-300 bg-linear-to-r from-amber-50 via-orange-50 to-amber-50 shadow-sm">
      <div className="relative flex flex-wrap items-center justify-between gap-2 overflow-hidden bg-linear-to-br from-[#103e20] via-[#245d20] to-[#093e22] px-3 py-3 text-white @sm:px-4">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-lime-300/15" preserveAspectRatio="xMidYMid slice">
          <defs><pattern id="campaign-leaves" width="104" height="80" patternUnits="userSpaceOnUse">
            <path d="M-8 60Q-2 21 46 24Q21 56-8 60ZM-8 60L27 33M63 84Q43 47 82 23Q87 55 63 84ZM63 84L75 43M51 15Q60-11 98-8Q75 16 51 15Z" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          </pattern></defs>
          <rect width="100%" height="100%" fill="url(#campaign-leaves)" />
        </svg>
        <div className="relative flex min-w-0 flex-1 items-center gap-1.5">
          <Zap className="size-6 shrink-0 fill-yellow-300 text-yellow-300 @sm:size-7" aria-hidden="true"/>
          <strong className="text-lg leading-tight font-extrabold wrap-anywhere @sm:text-2xl">{campaign.name}</strong>
        </div>
        {campaign.showCountdown && <Countdown endAt={campaign.endAt} previewAt={previewAt} />}
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-2.5 py-3 @xs:gap-x-3 @sm:px-4">
        <strong className="text-[26px] leading-tight font-black text-orange-700 @xs:text-[28px] @sm:text-4xl">{money(price)}</strong>
        <del className="text-sm font-semibold text-stone-500 @xs:text-base">{money(regular)}</del>
        {percent > 0 && <span className="rounded-full bg-orange-100 px-2 py-1 text-xs font-extrabold text-orange-800">{language === "bn" ? toBanglaDigits(percent) : percent}% {t("ছাড়", "OFF")}</span>}
        <span className="text-sm font-extrabold text-green-900 @xs:text-base @sm:border-l @sm:border-amber-400 @sm:pl-3 @sm:text-xl">{t("সাশ্রয়", "Save")} {money(regular - price)}</span>
      </div>
    </div>
  );
}
