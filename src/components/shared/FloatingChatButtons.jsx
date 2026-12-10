"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { MessageCircle, X, ExternalLink } from "lucide-react";
import { trackEvent } from "@/lib/fbpixel";
import { useLanguage } from "./LanguageProvider";

function formatWhatsappLink(number) {
  if (!number) return null;
  if (String(number).startsWith("http")) return number;
  const digits = String(number).replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("01") ? `88${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

export default function FloatingChatButtons({
  settings,
  placement = "floating",
  fallback = null,
}) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  // মোডাল খোলা থাকলে ব্যাকগ্রাউন্ড স্ক্রল বন্ধ ও Esc চাপলে ক্লোজ
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (pathname?.startsWith("/admin")) return null;

  const siteName = settings?.siteName || "asokini.com";
  const whatsappUrl = formatWhatsappLink(settings?.whatsapp);
  const messengerUrl = settings?.messengerUrl;

  if (!whatsappUrl && !messengerUrl) return fallback;

  const inMobileNav = placement === "mobile-nav";
  const hideFloatingOnMobile =
    placement === "shop" && !pathname?.startsWith("/checkout");

  return (
    <>
      {/* ১টি সিঙ্গেল ফ্লোটিং মেসেজ বাটন */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("সরাসরি মেসেজ করুন", "Message us")}
        aria-haspopup="dialog"
        className={
          inMobileNav
            ? "flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-semibold leading-3 text-orange-700 focus-visible:outline-2 focus-visible:outline-orange-600"
            : `fixed bottom-20 right-3 z-40 size-12 cursor-pointer items-center justify-center rounded-full bg-gradient-to-tr from-orange-600 to-orange-500 text-white shadow-lg shadow-orange-500/35 transition-transform hover:scale-105 active:scale-90 sm:right-5 sm:size-14 md:bottom-6 ${hideFloatingOnMobile ? "hidden md:flex" : "flex"}`
        }
      >
        {inMobileNav ? (
          <>
            <span className="rounded-full bg-orange-50 px-2.5 py-0.5">
              <MessageCircle className="size-4.5" aria-hidden="true" />
            </span>
            <span>{t("চ্যাট", "Chat")}</span>
          </>
        ) : (
          <>
            <MessageCircle className="size-6" aria-hidden="true" />
            <span className="absolute right-0.5 top-0.5 size-3 rounded-full border-2 border-white bg-emerald-400" />
          </>
        )}
      </button>

      {/* ক্লিক করলে ওপেন হওয়া মোডাল (মোবাইলে Bottom Sheet, ডেস্কটপে Center Modal) */}
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={t("যোগাযোগের মাধ্যম", "Contact options")}
          >
            {/* ব্যাকড্রপ */}
            <div
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
              aria-hidden="true"
            />

            {/* মোডাল বক্স */}
            <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6">
              {/* মোবাইলের ড্র্যাগ হ্যান্ডেল */}
              <div className="sm:hidden flex justify-center pt-2.5 pb-1">
                <span className="w-11 h-1.5 rounded-full bg-gray-300" />
              </div>

              {/* হেডার */}
              <div className="flex items-start justify-between gap-3 px-5 pt-3 sm:pt-5 pb-4 border-b border-gray-100">
                <div>
                  <h3 className="text-base sm:text-lg font-extrabold text-gray-900">
                    {t("সরাসরি মেসেজ করুন", "Message us")}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                    {t(
                      `${siteName}-এ যেকোনো প্রশ্ন বা অর্ডারের জন্য মাধ্যম বেছে নিন`,
                      "Choose a way to contact us about a question or order."
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t("বন্ধ করুন", "Close")}
                  className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* ২টি আলাদা অপশন: WhatsApp ও Messenger */}
              <div
                className={`grid gap-3 px-5 pt-5 ${
                  whatsappUrl && messengerUrl ? "grid-cols-2" : "grid-cols-1"
                }`}
              >
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      trackEvent("Contact", { channel: "whatsapp" });
                      setOpen(false);
                    }}
                    className="group flex flex-col items-center text-center p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50 hover:border-emerald-400 hover:shadow-md transition-all active:scale-[0.98]"
                  >
                    <span className="w-13 h-13 rounded-2xl bg-[#25D366] text-white flex items-center justify-center shadow-md shadow-emerald-500/25 mb-3 group-hover:scale-105 transition-transform">
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="w-7 h-7"
                      >
                        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm5.79 14.01c-.24.68-1.42 1.31-1.97 1.39-.51.07-1.15.1-1.86-.12-.43-.14-.98-.32-1.69-.63-2.98-1.29-4.92-4.29-5.07-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.02 2.1 1.34 2.4 1.49.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.01.96.3.15.49.22.57.34.07.12.07.72-.17 1.4z" />
                      </svg>
                    </span>

                    <span className="text-sm font-extrabold text-gray-900">
                      WhatsApp
                    </span>
                    <span className="text-[11px] text-emerald-700 font-medium mt-0.5 inline-flex items-center gap-1">
                      <span>{t("চ্যাট করুন", "Chat now")}</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                )}

                {messengerUrl && (
                  <a
                    href={messengerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      trackEvent("Contact", { channel: "messenger" });
                      setOpen(false);
                    }}
                    className="group flex flex-col items-center text-center p-4 rounded-2xl border border-blue-200 bg-blue-50/60 hover:bg-blue-50 hover:border-blue-400 hover:shadow-md transition-all active:scale-[0.98]"
                  >
                    <span className="w-13 h-13 rounded-2xl bg-[#0084FF] text-white flex items-center justify-center shadow-md shadow-blue-500/25 mb-3 group-hover:scale-105 transition-transform">
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="w-7 h-7"
                      >
                        <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.19 5.44 3.14 7.17.16.14.26.35.27.57l.05 1.78c.02.57.61.94 1.13.71l1.98-.87c.17-.08.36-.1.55-.06.91.25 1.88.39 2.88.39 5.64 0 10-4.13 10-9.7C22 6.13 17.64 2 12 2zm5.98 7.51-2.93 4.65c-.47.74-1.47.92-2.16.39l-2.34-1.76a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.18-.69-.63l2.93-4.65c.47-.74 1.47-.92 2.16-.39l2.34 1.76a.6.6 0 0 0 .72 0l3.16-2.4c.42-.32.97.18.69.63z" />
                      </svg>
                    </span>

                    <span className="text-sm font-extrabold text-gray-900">
                      Messenger
                    </span>
                    <span className="text-[11px] text-blue-700 font-medium mt-0.5 inline-flex items-center gap-1">
                      <span>{t("ইনবক্স করুন", "Send a message")}</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
