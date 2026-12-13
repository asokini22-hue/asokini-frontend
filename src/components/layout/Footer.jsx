"use client";

import Link from "next/link";
import {
  Banknote,
  ShieldCheck,
  Truck,
  RefreshCw,
  Phone,
  MessageCircle,
  Send,
  ArrowUp,
  ChevronRight,
  Clock,
} from "lucide-react";
import { DEFAULT_DELIVERY_CHARGES, toBanglaDigits } from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";

const TRUST_ITEMS = [
  {
    icon: Banknote,
    title: "১০০% ক্যাশ অন ডেলিভারি",
    titleEn: "100% cash on delivery",
    desc: "অগ্রিম ১ টাকাও দিতে হবে না",
    descEn: "No advance payment required",
  },
  {
    icon: ShieldCheck,
    title: "পণ্য দেখে পেমেন্ট",
    titleEn: "Pay after checking",
    desc: "হাতে পেয়ে যাচাই করার সুবিধা",
    descEn: "Inspect your order on delivery",
  },
  {
    icon: Truck,
    title: "দ্রুত হোম ডেলিভারি",
    titleEn: "Fast home delivery",
    desc: "ঢাকায় ১-২ দিন, সারা দেশে ২-৪ দিন",
    descEn: "1–2 days in Dhaka, 2–4 days nationwide",
  },
  {
    icon: RefreshCw,
    title: "৩ দিনের সহজ রিটার্ন",
    titleEn: "Easy 3-day returns",
    desc: "ত্রুটিপূর্ণ পণ্যে বিনা খরচে পরিবর্তন",
    descEn: "Free replacement for defective products",
  },
];

function buildWhatsAppHref(raw) {
  if (!raw) return null;
  if (raw.startsWith("http")) return raw;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  const formatted = digits.startsWith("01") ? `88${digits}` : digits;
  return `https://wa.me/${formatted}`;
}

export default function Footer({ settings, setting }) {
  const { t, language } = useLanguage();

  // layout থেকে settings বা setting যে নামেই প্রপ আসুক, নিরাপদে হ্যান্ডেল করবে
  const s = settings || setting || {};
  const siteName = s.siteName || "asokini.com";
  const phone = s.phone || "01339909035";
  const whatsappUrl = buildWhatsAppHref(s.whatsapp || phone);
  const messengerUrl = s.messengerUrl || null;
  const dhakaCharge = s.deliveryChargeDhaka ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeDhaka;
  const outsideCharge = s.deliveryChargeOutside ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeOutside;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);
  const currentYear = formatDigits(new Date().getFullYear());

  return (
    <footer className="relative mt-10 bg-slate-950 text-slate-300 border-t border-slate-800/80 pb-24 md:pb-8">
      {/* হালকা কমলা টপ গ্লো লাইন */}
      <div className="h-1 w-full bg-gradient-to-r from-orange-600 via-amber-500 to-orange-600" />

      {/* লেয়ার ১: টপ ট্রাস্ট ও সার্ভিস স্ট্রিপ */}
      <div className="border-b border-slate-800/80 bg-slate-900/60">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {TRUST_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:border-orange-500/30 transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-white leading-snug">
                      {t(item.title, item.titleEn)}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 leading-snug">
                      {t(item.desc, item.descEn)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* লেয়ার ২: মেইন ৪-কলাম স্মার্ট গ্রিড */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* কলাম ১: ব্র্যান্ড ও সরাসরি যোগাযোগ (৪ কলাম স্প্যান) */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-2xl font-extrabold tracking-tight text-white"
            >
              <span className="text-orange-500">{siteName}</span>
            </Link>

            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              {t(
                "দৈনন্দিন জীবনের মানসম্মত ও যাচাইকৃত পণ্য সরাসরি আপনার দোরগোড়ায়। সারা বাংলাদেশে ১০০% ক্যাশ অন ডেলিভারিতে নিরাপদ অনলাইন শপিং।",
                "Quality-checked everyday products delivered to your door. Shop safely across Bangladesh with 100% cash on delivery."
              )}
            </p>

            {/* পিল গ্লাস হেল্পলাইন বাটন */}
            <div id="shop-support" className="flex scroll-mt-20 flex-wrap items-center gap-2 pt-1">
              <a
                href={`tel:${phone}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-orange-500 text-white text-xs sm:text-sm font-semibold border border-white/10 transition-colors"
              >
                <Phone className="w-4 h-4 text-orange-400 group-hover:text-white" />
                <span>{phone}</span>
              </a>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-white text-xs sm:text-sm font-semibold border border-emerald-500/25 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp</span>
                </a>
              )}

              {messengerUrl && (
                <a
                  href={messengerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-blue-500/15 hover:bg-blue-500 text-blue-300 hover:text-white text-xs sm:text-sm font-semibold border border-blue-500/25 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Messenger</span>
                </a>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
              <Clock className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span>
                {t(
                  "কাস্টমার সাপোর্ট: প্রতিদিন সকাল ৯টা – রাত ১১টা",
                  "Customer support: daily, 9 AM – 11 PM"
                )}
              </span>
            </div>
          </div>

          {/* কলাম ২: দরকারি লিংকস (২ কলাম স্প্যান) */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              {t("শপিং গাইড", "Shopping guide")}
            </h4>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: "হোমপেজ", englishLabel: "Home", href: "/" },
                { label: "সব পণ্য দেখুন", englishLabel: "Browse all products", href: "/products" },
                { label: "ডিসকাউন্ট ডিল", englishLabel: "Discounts", href: "/products?sort=discount_desc" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-1.5 text-slate-400 hover:text-orange-400 transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-orange-400 transition-colors" />
                    <span>{t(link.label, link.englishLabel)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* কলাম ৩: পলিসি ও তথ্য (২ কলাম স্প্যান) */}
          <div className="lg:col-span-2 space-y-3.5">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">
              {t("তথ্য ও পলিসি", "Information & policies")}
            </h4>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: "আমাদের সম্পর্কে", englishLabel: "About us", href: "/about-us" },
                { label: "রিটার্ন ও রিফান্ড পলিসি", englishLabel: "Returns & refunds", href: "/return-policy" },
                { label: "প্রাইভেসি পলিসি", englishLabel: "Privacy policy", href: "/privacy-policy" },
                { label: "শর্তাবলী", englishLabel: "Terms & conditions", href: "/terms-and-conditions" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group inline-flex items-center gap-1.5 text-slate-400 hover:text-orange-400 transition-colors"
                  >
                    <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-orange-400 transition-colors" />
                    <span>{t(link.label, link.englishLabel)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* কলাম ৪: ডেলিভারি চার্জ */}
          <div className="lg:col-span-4">
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
              <h4 className="text-sm font-bold text-white">
                {t("ডেলিভারি চার্জ", "Delivery charges")}
              </h4>
              <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-200">
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
                  {t("ঢাকায়", "Dhaka")} ৳{formatDigits(dhakaCharge)}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
                  {t("বাইরে", "Outside Dhaka")} ৳{formatDigits(outsideCharge)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* লেয়ার ৩: বটম বার */}
      <div className="border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {currentYear} <span className="text-white font-semibold">{siteName}</span> —{" "}
            {t("সর্বস্বত্ব সংরক্ষিত।", "All rights reserved.")}
          </p>

          <div className="flex items-center gap-3">
            <p>
              Created by <span className="font-semibold text-orange-400">Md Deluar Hossen Srabon</span>
            </p>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label={t("উপরে যান", "Back to top")}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-orange-500 text-white flex items-center justify-center border border-white/10 transition-colors cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
