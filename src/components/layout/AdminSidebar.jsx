"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Megaphone,
  FolderTree,
  Image as ImageIcon,
  FileText,
  Settings,
  LogOut,
  ExternalLink,
  X,
} from "lucide-react";
import { adminLogout } from "@/services/admin.service";
import LanguageToggle from "@/components/shared/LanguageToggle";
import { useLanguage } from "@/components/shared/LanguageProvider";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "ড্যাশবোর্ড", englishLabel: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "অর্ডার ম্যানেজমেন্ট", englishLabel: "Order management", icon: ShoppingCart },
  { href: "/admin/products", label: "প্রোডাক্টসমূহ", englishLabel: "Products", icon: Package },
  { href: "/admin/campaigns", label: "ক্যাম্পেইন", englishLabel: "Campaigns", icon: Megaphone },
  { href: "/admin/categories", label: "ক্যাটাগরি", englishLabel: "Categories", icon: FolderTree },
  { href: "/admin/banners", label: "ব্যানার", englishLabel: "Banners", icon: ImageIcon },
  { href: "/admin/pages", label: "কাস্টম পেজ", englishLabel: "Custom pages", icon: FileText },
  { href: "/admin/settings", label: "সাইট সেটিংস", englishLabel: "Site settings", icon: Settings },
];

export default function AdminSidebar({ admin, mobileOpen, onClose }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useLanguage();

  const handleLogout = async () => {
    try {
      await adminLogout();
      queryClient.removeQueries({ queryKey: ["admin-me"] });
      toast.success(t("সফলভাবে লগআউট হয়েছে।", "Logged out successfully."));
      router.replace("/admin/login");
    } catch (err) {
      toast.error(err?.message || t("লগআউট করতে সমস্যা হয়েছে।", "Could not log out."));
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-linear-to-b from-[#0b1529] to-[#070f20] text-slate-200 w-64">
      {/* ব্র্যান্ড হেডার */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-gray-800 shrink-0">
        <Link href="/admin/dashboard" className="text-lg font-bold text-orange-500">
          asokini <span className="text-xs font-medium text-gray-400">Admin</span>
        </Link>
        <LanguageToggle className="max-lg:hidden!" />
        <button
          type="button"
          onClick={onClose}
          aria-label={t("মেনু বন্ধ করুন", "Close menu")}
          className="lg:hidden p-1 text-gray-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* নেভিগেশন লিংক */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              onClick={onClose}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? "bg-linear-to-r from-orange-600 to-orange-500 text-white shadow-md shadow-orange-500/15"
                  : "text-gray-300 hover:bg-gray-800 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{t(item.label, item.englishLabel)}</span>
            </Link>
          );
        })}
      </nav>

      {/* নিচের অংশ: স্টোরফ্রন্ট লিংক, অ্যাডমিন নাম ও লগআউট */}
      <div className="p-3 border-t border-gray-800 space-y-2 shrink-0">
        {admin && (
          <div className="px-3 py-2 rounded-lg bg-gray-800/70">
            <p className="text-xs font-semibold text-white truncate">{admin.name}</p>
            <p className="text-[11px] text-gray-400 truncate">{admin.email}</p>
          </div>
        )}

        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-gray-300 hover:bg-gray-800 hover:text-white transition-colors"
        >
          <ExternalLink className="w-4 h-4" />
          <span>{t("ওয়েবসাইট দেখুন", "View website")}</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{t("লগআউট", "Log out")}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* ডেস্কটপ সাইডবার */}
      <aside className="hidden lg:block fixed left-0 top-0 bottom-0 z-30">
        {sidebarContent}
      </aside>

      {/* মোবাইল ড্রয়ার */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div onClick={onClose} className="fixed inset-0 bg-black/50" />
          <div className="relative z-10 h-full shadow-2xl">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
