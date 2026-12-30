"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save, Loader2, Globe, Bell, BarChart3 } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { getMetaStatus, updateAdminSettings } from "@/services/admin.service";
import { getSettings } from "@/services/category.service";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { DEFAULT_DELIVERY_CHARGES } from "@/lib/utils";

function MetaDeliveryStatus() {
  const { t } = useLanguage();
  const check = useMutation({ mutationFn: getMetaStatus });
  const status = check.data?.data;
  return (
    <div className="mt-4 space-y-2 rounded-lg border p-4 text-sm">
      <button type="button" className="rounded bg-slate-800 px-3 py-2 text-white"
        disabled={check.isPending} onClick={() => check.mutate()}>
        {check.isPending ? "…" : t("সার্ভারের Purchase রিপোর্ট দেখুন", "Check server purchases")}
      </button>
      {check.isError && <p role="alert">{t("রিপোর্ট পাওয়া যায়নি। অ্যাডমিন লগইন ও ব্যাকএন্ড আপডেট যাচাই করুন।", "Report unavailable. Check admin login and backend version.")}</p>}
      {status && <>
        <p>{status.purchaseEventOn} · {status.graphVersion} · Test code {status.testCodeAttached ? "ON" : "OFF"}</p>
        {status.pixels.map((pixel, index) => {
          const result = pixel.lastDelivery;
          const label = !pixel.enabled ? t("বন্ধ", "Off")
            : !pixel.validIdFormat ? t("ID সঠিক নয়", "Invalid ID")
            : !pixel.tokenConfigured ? t("টোকেন নেই", "Missing token")
            : !result ? t("সাম্প্রতিক ফলাফল নেই", "No recent result")
            : result.status === "accepted" ? t("Meta গ্রহণ করেছে", "Accepted by Meta")
            : result.status === "network" ? t("নেটওয়ার্ক ত্রুটি", "Network error")
            : t("Meta গ্রহণ নিশ্চিত করেনি", "Acceptance unconfirmed");
          return <p key={index}>Pixel {index + 1} · {label}
            {result && <> · {result.orderNumber} · {new Date(result.at).toLocaleString()}
              {result.httpStatus && ` · HTTP ${result.httpStatus}`}
              {result.errorCode && ` · Meta #${result.errorCode}`}
              {result.subcode && ` / ${result.subcode}`}
            </>}
          </p>;
        })}
        <p>{t("উপরে বর্তমান সার্ভার প্রসেসের সর্বশেষ ফলাফল দেখানো হয়। রিস্টার্টে এটি মুছে যায়।", "Latest result per server process. Resets on restart.")}</p>
        <p>{t("সাম্প্রতিক অর্ডারে সব সক্রিয় Pixel থেকে গ্রহণের নিশ্চিত রেকর্ড", "Recent orders with acceptance recorded for all enabled pixels")} · {status.recentOrders.filter(o => o.purchaseEventSent).length}/{status.recentOrders.length}</p>
      </>}
    </div>
  );
}

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { data, isLoading } = useSettings();

  const [draft, setForm] = useState(null);
  const s = data?.data ?? {};
  const form = draft ?? {
    siteName: s.siteName || "asokini.com",
    logoUrl: s.logoUrl || "",
    phone: s.phone || "",
    whatsapp: s.whatsapp || "",
    messengerUrl: s.messengerUrl || "",
    announcementText: s.announcementText || "",
    deliveryChargeDhaka: s.deliveryChargeDhaka ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeDhaka,
    deliveryChargeOutside: s.deliveryChargeOutside ?? DEFAULT_DELIVERY_CHARGES.deliveryChargeOutside,
    popupEnabled: s.popupEnabled !== false,
    popupIntervalMinSec: s.popupIntervalMinSec ?? 15,
    popupIntervalMaxSec: s.popupIntervalMaxSec ?? 20,
    popupDurationSec: s.popupDurationSec ?? 5,
    pixelEnabled: Boolean(s.pixelEnabled),
    pixelId: s.pixelId || "",
    pixel2Enabled: Boolean(s.pixel2Enabled),
    pixel2Id: s.pixel2Id || "",
    purchaseEventOn: s.purchaseEventOn || "ORDER_CREATED",
  };

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      await updateAdminSettings(payload);
      const result = await getSettings();
      const saved = result.data;
      if (!saved || (saved.pixelId ?? "") !== payload.pixelId ||
          saved.pixelEnabled !== payload.pixelEnabled ||
          (saved.pixel2Id ?? "") !== payload.pixel2Id ||
          (saved.pixel2Enabled ?? false) !== payload.pixel2Enabled) {
        throw new Error(t(
          "সার্ভারে Pixel সেটিংস মেলেনি। ব্যাকএন্ড ও ডেটাবেস আপডেট করে আবার সেভ করুন।",
          "Pixel settings did not match on the server. Update the backend and database, then save again."
        ));
      }
      return result;
    },
    onSuccess: (result) => {
      toast.success(t("সাইট সেটিংস সফলভাবে আপডেট হয়েছে!", "Site settings updated successfully!"));
      queryClient.setQueryData(["site-settings"], result);
    },
    onError: (err) => toast.error(err?.message || t("সেটিংস সেভ করতে সমস্যা হয়েছে।", "Could not save settings.")),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.pixel2Enabled && form.pixel2Id === (form.pixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID)) {
      return toast.error(t("দুটি আলাদা Pixel ID দিন", "Enter two different Pixel IDs"));
    }
    saveMutation.mutate({
      ...form,
      deliveryChargeDhaka: Number(form.deliveryChargeDhaka) || 0,
      deliveryChargeOutside: Number(form.deliveryChargeOutside) || 0,
      popupIntervalMinSec: Number(form.popupIntervalMinSec) || 15,
      popupIntervalMaxSec: Number(form.popupIntervalMaxSec) || 20,
      popupDurationSec: Number(form.popupDurationSec) || 5,
    });
  };

  if (isLoading) {
    return <div className="p-8 text-center text-sm text-gray-500">{t("সেটিংস লোড হচ্ছে...", "Loading settings...")}</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {t("গ্লোবাল সাইট ও পপআপ সেটিংস", "Global site and popup settings")}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {t("স্টোরের যোগাযোগ, ডেলিভারি চার্জ, লাইভ সেলস পপআপ ও Meta Pixel কনফিগার করুন", "Configure store contact details, delivery charges, sales popups, and Meta Pixel.")}
          </p>
        </div>

        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white text-sm font-bold rounded-xl shadow-xs"
        >
          {saveMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{t("সেভ করুন", "Save settings")}</span>
        </button>
      </div>

      <Link href="/admin/campaigns" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-green-200 bg-green-50 p-5 text-green-900">
        <strong>{t("পণ্যের ক্যাম্পেইন", "Product campaigns")}</strong>
        <span className="text-sm font-semibold">{t("অফার ও কাউন্টডাউন সেট করুন", "Set prices and countdowns")} →</span>
      </Link>

      {/* ১. সাধারণ তথ্য ও ডেলিভারি চার্জ */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
          <Globe className="w-4 h-4 text-orange-600" />
          <h2 className="font-bold text-gray-900 text-sm sm:text-base">
            {t("সাধারণ তথ্য ও ডেলিভারি চার্জ", "General information and delivery charges")}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("সাইটের নাম", "Site name")}
            </label>
            <input
              type="text"
              value={form.siteName}
              onChange={(e) => setForm({ ...form, siteName: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("লোগো URL (Cloudinary)", "Logo URL (Cloudinary)")}
            </label>
            <input
              type="url"
              value={form.logoUrl}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              placeholder="https://res.cloudinary.com/..."
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("হটলাইন ফোন নম্বর", "Hotline phone number")}
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="017XXXXXXXX"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              WhatsApp নম্বর
            </label>
            <input
              type="text"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              placeholder="017XXXXXXXX"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Messenger লিংক
            </label>
            <input
              type="url"
              value={form.messengerUrl}
              onChange={(e) => setForm({ ...form, messengerUrl: e.target.value })}
              placeholder="https://m.me/yourpage"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("অ্যানাউন্সমেন্ট বার টেক্সট", "Announcement bar text")}
            </label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              placeholder={t("সারা বাংলাদেশে ক্যাশ অন ডেলিভারি! অর্ডার করতে কল করুন...", "Cash on delivery across Bangladesh! Call to order...")}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("ঢাকার ভেতরে ডেলিভারি চার্জ (৳)", "Delivery charge inside Dhaka (৳)")}
            </label>
            <input
              type="number"
              min="0"
              value={form.deliveryChargeDhaka}
              onChange={(e) =>
                setForm({ ...form, deliveryChargeDhaka: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("ঢাকার বাইরে ডেলিভারি চার্জ (৳)", "Delivery charge outside Dhaka (৳)")}
            </label>
            <input
              type="number"
              min="0"
              value={form.deliveryChargeOutside}
              onChange={(e) =>
                setForm({ ...form, deliveryChargeOutside: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>
      </section>

      {/* ২. Recent Sales Notification Popup */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-600" />
            <h2 className="font-bold text-gray-900 text-sm sm:text-base">
              Recent Sales Notification Popup
            </h2>
          </div>

          <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.popupEnabled}
              onChange={(e) => setForm({ ...form, popupEnabled: e.target.checked })}
              className="accent-orange-600 w-4 h-4"
            />
            <span>{t("পপআপ চালু রাখুন", "Enable popup")}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("সর্বনিম্ন বিরতি (সেকেন্ড)", "Minimum interval (seconds)")}
            </label>
            <input
              type="number"
              min="5"
              value={form.popupIntervalMinSec}
              onChange={(e) =>
                setForm({ ...form, popupIntervalMinSec: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("সর্বোচ্চ বিরতি (সেকেন্ড)", "Maximum interval (seconds)")}
            </label>
            <input
              type="number"
              min="5"
              value={form.popupIntervalMaxSec}
              onChange={(e) =>
                setForm({ ...form, popupIntervalMaxSec: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("কতক্ষণ দেখাবে (সেকেন্ড)", "Display duration (seconds)")}
            </label>
            <input
              type="number"
              min="2"
              value={form.popupDurationSec}
              onChange={(e) =>
                setForm({ ...form, popupDurationSec: e.target.value })
              }
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>
        </div>
      </section>

      {/* ৩. Meta Pixel ও Conversions API */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-blue-600" />
            <h2 className="font-bold text-gray-900 text-sm sm:text-base">
              Meta Pixel & Conversions API
            </h2>
          </div>

          <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.pixelEnabled}
              onChange={(e) => setForm({ ...form, pixelEnabled: e.target.checked })}
              className="accent-orange-600 w-4 h-4"
            />
            <span>{t("Pixel 1 চালু রাখুন", "Enable Pixel 1")}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Meta Pixel 1 ID
            </label>
            <input
              type="text"
              value={form.pixelId}
              pattern="[0-9]+"
              inputMode="numeric"
              maxLength={50}
              onChange={(e) => setForm({ ...form, pixelId: e.target.value })}
              placeholder="যেমন: 123456789012345"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-gray-700 mb-1">
              <label htmlFor="pixel2Id">Meta Pixel 2 ID</label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="accent-orange-600"
                  checked={form.pixel2Enabled}
                  onChange={(e) => setForm({ ...form, pixel2Enabled: e.target.checked })}
                />
                {t("Pixel 2 চালু রাখুন", "Enable Pixel 2")}
              </label>
            </div>
            <input id="pixel2Id" type="text" inputMode="numeric" pattern="[0-9]+" maxLength={50}
              required={form.pixel2Enabled}
              value={form.pixel2Id}
              onChange={(e) => setForm({ ...form, pixel2Id: e.target.value })}
              placeholder="123456789012345"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("Purchase ইভেন্ট কখন যাবে?", "When should the Purchase event fire?")}
            </label>
            <select
              value={form.purchaseEventOn}
              onChange={(e) => setForm({ ...form, purchaseEventOn: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:border-orange-500"
            >
              <option value="ORDER_CREATED">
                {t("অর্ডার তৈরির সাথে সাথে (ORDER_CREATED)", "When the order is created (ORDER_CREATED)")}
              </option>
              <option value="ORDER_CONFIRMED">
                {t("অ্যাডমিন কনফার্ম করার পর (ORDER_CONFIRMED — COD-র জন্য সেরা)", "After admin confirmation (ORDER_CONFIRMED — recommended for COD)")}
              </option>
            </select>
          </div>
        </div>

        <p className="text-xs text-gray-500 bg-blue-50/70 border border-blue-100 rounded-xl p-3">
          {t(
            "নিরাপত্তার জন্য Meta Conversions API Access Token এখানে রাখা হয়নি—এটি সরাসরি ব্যাকএন্ড সার্ভারের",
            "For security, the Meta Conversions API access token is not stored here. Set it in the backend server's"
          )}{" "}
          <code>.env</code>{" "}
          {t("ফাইলে", "file as")} (Pixel 1 — <code>META_CAPI_ACCESS_TOKEN</code>, Pixel 2 — <code>META_CAPI_ACCESS_TOKEN_2</code>).
        </p>
        <MetaDeliveryStatus />
      </section>
    </form>
  );
}
