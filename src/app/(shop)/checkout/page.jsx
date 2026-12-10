"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import CheckoutForm from "@/components/shop/CheckoutForm";
import { useCartStore } from "@/store/useCartStore";
import { useSettings } from "@/hooks/useSettings";
import { useLanguage } from "@/components/shared/LanguageProvider";

export default function CheckoutPage() {
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const items = useCartStore((state) => state.items);
  const { data: settingsRes } = useSettings();
  const settings = settingsRes?.data || null;

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14 text-center text-sm text-gray-500">
        {t("চেকআউট লোড হচ্ছে...", "Loading checkout...")}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-xs">
          <ShoppingBag className="w-14 h-14 text-gray-300 mx-auto mb-3" />
          <h1 className="text-lg font-bold text-gray-900 mb-1">{t("আপনার কার্ট খালি!", "Your cart is empty!")}</h1>
          <p className="text-sm text-gray-500 mb-6">
            {t("অর্ডার করতে আগে আপনার পছন্দের পণ্য কার্টে যোগ করুন।", "Add products to your cart before placing an order.")}
          </p>
          <Link
            href="/products"
            className="inline-block px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm rounded-xl"
          >
            {t("শপিংয়ে ফিরে যান", "Continue shopping")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{t("চেকআউট (ক্যাশ অন ডেলিভারি)", "Checkout (cash on delivery)")}</h1>
      <CheckoutForm settings={settings} />
    </div>
  );
}