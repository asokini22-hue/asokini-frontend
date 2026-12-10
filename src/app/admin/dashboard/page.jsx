"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  Banknote,
  AlertTriangle,
  ArrowRight,
  Plus,
} from "lucide-react";
import { getAdminDashboard } from "@/services/admin.service";
import { formatPrice, toBanglaDigits, getStockBadge } from "@/lib/utils";
import ReportsAnalytics from "@/components/admin/ReportsAnalytics";
import { useLanguage } from "@/components/shared/LanguageProvider";

export default function AdminDashboardPage() {
  const { t, language } = useLanguage();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: getAdminDashboard,
    staleTime: 30 * 1000,
  });

  const stats = data?.data || {};
  const lowStockProducts = Array.isArray(stats.lowStockProducts)
    ? stats.lowStockProducts
    : [];

  const statCards = [
    {
      label: t("আজকের নতুন অর্ডার", "New orders today"),
      value: language === "en" ? String(stats.todayOrders ?? 0) : toBanglaDigits(stats.todayOrders ?? 0),
      icon: ShoppingBag,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: t("পেন্ডিং অর্ডার", "Pending orders"),
      value: language === "en" ? String(stats.pendingOrders ?? 0) : toBanglaDigits(stats.pendingOrders ?? 0),
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
      href: "/admin/orders?status=PENDING",
    },
    {
      label: t("কনফার্মড রেভিনিউ", "Confirmed revenue"),
      value: formatPrice(stats.confirmedRevenue ?? 0, language),
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: t("ডেলিভারড রেভিনিউ", "Delivered revenue"),
      value: formatPrice(stats.deliveredRevenue ?? 0, language),
      icon: Banknote,
      color: "bg-orange-50 text-orange-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* হেডার ও কুইক অ্যাকশন */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {t("সেলস ড্যাশবোর্ড", "Sales dashboard")}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {t("asokini.com-এর আজকের অর্ডার, রেভিনিউ এবং স্টকের সারসংক্ষেপ", "Today's orders, revenue, and inventory summary for asokini.com")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/orders"
            className="px-4 py-2 bg-white border border-gray-300 hover:border-orange-500 text-gray-700 text-xs sm:text-sm font-semibold rounded-xl transition-colors"
          >
            {t("অর্ডার দেখুন", "View orders")}
          </Link>
          <Link
            href="/admin/products/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{t("নতুন পণ্য", "New product")}</span>
          </Link>
        </div>
      </div>

      {isError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {t(
            "ড্যাশবোর্ডের ডেটা লোড করতে সমস্যা হয়েছে। ব্যাকএন্ড সার্ভার চালু আছে কি না দেখুন।",
            "Could not load dashboard data. Check that the backend server is running."
          )}
        </div>
      )}

      {/* ৪টি মূল অ্যানালিটিক্স কার্ড */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const inner = (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:border-orange-200 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs sm:text-sm font-medium text-gray-500">
                  {card.label}
                </span>
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.color}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              {isLoading ? (
                <div className="h-7 w-24 bg-gray-200 rounded animate-pulse" />
              ) : (
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              )}
            </div>
          );

          return card.href ? (
            <Link key={card.label} href={card.href} className="block">
              {inner}
            </Link>
          ) : (
            <div key={card.label}>{inner}</div>
          );
        })}
      </div>

      <ReportsAnalytics />

      {/* লো-স্টক অ্যালার্ট সেকশন */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-gray-900">
              {t("লো-স্টক ও স্টক শেষ অ্যালার্ট", "Low-stock and out-of-stock alerts")} (
              {language === "en" ? lowStockProducts.length : toBanglaDigits(lowStockProducts.length)})
            </h2>
          </div>
          <Link
            href="/admin/products"
            className="text-xs font-semibold text-orange-600 hover:underline flex items-center gap-1"
          >
            <span>{t("সব পণ্য", "All products")}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-6 text-center text-sm text-gray-400">{t("লোড হচ্ছে...", "Loading...")}</div>
        ) : lowStockProducts.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            {t("বর্তমানে কোনো পণ্যের স্টক কম নেই।", "No products are currently low in stock.")}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-5 py-3">{t("পণ্যের নাম", "Product")}</th>
                  <th className="px-5 py-3">{t("বর্তমান স্টক", "Current stock")}</th>
                  <th className="px-5 py-3">{t("স্ট্যাটাস", "Status")}</th>
                  <th className="px-5 py-3 text-right">{t("অ্যাকশন", "Action")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {lowStockProducts.map((item) => {
                  const badge = getStockBadge(item.stockStatus);
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/70">
                      <td className="px-5 py-3 font-semibold text-gray-900">
                        {item.name}
                      </td>
                      <td className="px-5 py-3 font-bold text-gray-800">
                        {language === "en" ? item.stock : toBanglaDigits(item.stock)} {t("টি", "units")}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-xs font-semibold px-2.5 py-1 rounded-md ${badge.className}`}
                        >
                          {t(
                            badge.label,
                            {
                              "স্টক আছে": "In stock",
                              "সীমিত স্টক": "Limited stock",
                              "অর্ডার নেওয়া হচ্ছে": "Preorder",
                              "স্টক শেষ": "Out of stock",
                            }[badge.label]
                          )}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={`/admin/products/${item.id}/edit`}
                          className="text-xs font-semibold text-orange-600 hover:underline"
                        >
                          {t("স্টক আপডেট", "Update stock")} →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}