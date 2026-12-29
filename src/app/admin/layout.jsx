"use client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Menu, Loader2 } from "lucide-react";
import AdminSidebar from "@/components/layout/AdminSidebar";
import { OrderAlertProvider, OrderBanner } from "@/components/admin/OrderAlerts";
import "./admin.css";
import LanguageToggle from "@/components/shared/LanguageToggle";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { getAdminMe } from "@/services/admin.service";

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLoginPage = pathname === "/admin/login";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-me"],
    queryFn: getAdminMe,
    enabled: !isLoginPage,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  const admin = data?.data;

  useEffect(() => {
    if (isLoginPage) return;
    if (!isLoading && (isError || !admin || admin.role !== "ADMIN")) {
      router.replace("/admin/login");
    }
  }, [isLoginPage, isLoading, isError, admin, router]);

  // লগইন পেজে সাইডবার বা গার্ড ছাড়াই সরাসরি রেন্ডার
  if (isLoginPage) {
    return (
      <>
        <div className="fixed right-4 top-4 z-50">
          <LanguageToggle />
        </div>
        {children}
      </>
    );
  }

  // অথ ভেরিফিকেশন চলাকালীন লোডার
  if (isLoading || isError || !admin || admin.role !== "ADMIN") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 gap-3 text-gray-600">
        <Loader2 className="w-7 h-7 animate-spin text-orange-600" />
        <p className="text-sm font-medium">
          {t("অ্যাডমিন সেশন যাচাই হচ্ছে...", "Checking admin session...")}
        </p>
      </div>
    );
  }

  return (
    <OrderAlertProvider key={admin.id} adminId={admin.id}>
      <AdminSidebar
        admin={admin}
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* মূল কন্টেন্ট এরিয়া */}
      <div className="lg:pl-64 flex flex-col min-h-screen bg-slate-50">
        {/* মোবাইল টপবার */}
        <header className="lg:hidden sticky top-0 z-20 h-14 bg-white border-b border-gray-200 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="মেনু খুলুন"
            className="p-2 -ml-2 text-gray-700 hover:text-orange-600"
          >
            <Menu className="w-6 h-6" />
          </button>
          <span className="font-bold text-orange-600 text-base">asokini Admin</span>
          <LanguageToggle />
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {pathname !== "/admin/dashboard" && <OrderBanner floating />}
          {children}
        </main>
      </div>
    </OrderAlertProvider>
  );
}
