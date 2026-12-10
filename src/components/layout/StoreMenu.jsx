import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  ChevronRight,
  Headset,
  House,
  Info,
  LayoutGrid,
  LogIn,
  PackageSearch,
  ShoppingBag,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { HOME_PRODUCT_SECTIONS } from "@/lib/homeProductSections";

const flashSaleTag = HOME_PRODUCT_SECTIONS.find(({ key }) => key === "flashSale").tag;

const shortcuts = [
  { href: "/", label: "হোম", labelEn: "Home", icon: House, theme: "bg-sky-50 text-sky-700" },
  { href: "/products#product-categories", label: "ক্যাটাগরি", labelEn: "Categories", icon: LayoutGrid, theme: "bg-violet-50 text-violet-700" },
  { href: `/products?tag=${encodeURIComponent(flashSaleTag)}`, label: "ফ্ল্যাশ সেল", labelEn: "Flash Sale", icon: Zap, theme: "bg-amber-50 text-amber-700" },
  { href: "/products?sort=newest", label: "নতুন পণ্য", labelEn: "New Arrivals", icon: Sparkles, theme: "bg-emerald-50 text-emerald-700" },
  { href: "/products?featured=true", label: "ফিচার্ড", labelEn: "Featured", icon: Star, theme: "bg-orange-50 text-orange-700" },
  { href: "/products?onSale=true", label: "অফার", labelEn: "Offers", icon: BadgePercent, theme: "bg-rose-50 text-rose-700" },
];

const utilityLinks = [
  { href: "/track-order", label: "অর্ডার ট্র্যাক", labelEn: "Track Order", icon: PackageSearch },
  { href: "/#shop-support", label: "সহায়তা ও যোগাযোগ", labelEn: "Help & Support", icon: Headset },
  { href: "/about-us", label: "আমাদের সম্পর্কে", labelEn: "About Us", icon: Info },
  { href: "/admin/login", label: "স্টাফ সাইন ইন", labelEn: "Staff sign in", icon: LogIn },
];

const focusClass = "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange-600";

export default function StoreMenu({ pathname, onClose }) {
  const { t } = useLanguage();

  return (
    <nav
      id="navbar-dropdown"
      aria-label={t("দ্রুত মেনু", "Quick menu")}
      className="absolute inset-x-3 top-full z-50 mt-2.5 max-h-[calc(100dvh-9.5rem-env(safe-area-inset-bottom))] space-y-2.5 overflow-y-auto overscroll-contain rounded-3xl border border-orange-100 bg-white p-2.5 shadow-[0_14px_48px_#7c2d1226] md:inset-x-auto md:right-0 md:max-h-[calc(100dvh-5.5rem)] md:w-88"
    >
      <Link
        href="/products"
        onClick={onClose}
        className={`relative isolate flex min-h-16 items-center gap-3 overflow-hidden rounded-2xl bg-linear-to-br from-[#9a3412] via-[#c2410c] to-[#db4b08] px-3 py-2.5 text-white before:pointer-events-none before:absolute before:-top-8 before:-right-5 before:-z-10 before:h-28 before:w-36 before:rotate-[-26deg] before:rounded-[45%] before:bg-amber-300/25 after:pointer-events-none after:absolute after:-right-6 after:-bottom-8 after:-z-10 after:h-15 after:w-35 after:-rotate-18 after:rounded-[45%] after:bg-amber-300/40 ${focusClass}`}
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full border border-white/25 bg-white/15">
          <ShoppingBag aria-hidden="true" className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm leading-tight font-extrabold">{t("আসোকিনিতে স্বাগতম", "Welcome to Asokini")}</span>
          <span className="block text-xs leading-snug text-white/95">{t("সব পণ্য দেখুন", "Browse all products")}</span>
        </span>
        <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
      </Link>

      <ul className="grid grid-cols-3 gap-1.5">
        {shortcuts.map(({ href, label, labelEn, icon: Icon, theme }) => (
          <li key={href} className="min-w-0">
            <Link
              href={href}
              onClick={onClose}
              aria-current={pathname === href ? "page" : undefined}
              className={`flex min-h-15 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center transition-colors hover:bg-orange-100 aria-[current=page]:ring-1 aria-[current=page]:ring-inset aria-[current=page]:ring-current ${theme} ${focusClass}`}
            >
              <Icon aria-hidden="true" className="size-5" strokeWidth={2.15} />
              <span className="text-[11px] leading-tight font-bold text-slate-800">{t(label, labelEn)}</span>
            </Link>
          </li>
        ))}
      </ul>

      <ul className="divide-y divide-orange-100 overflow-hidden rounded-xl border border-orange-100 bg-orange-50/25">
        {utilityLinks.map(({ href, label, labelEn, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              onClick={onClose}
              aria-current={pathname === href ? "page" : undefined}
              className={`flex min-h-11 items-center gap-2.5 px-2.5 py-1.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-orange-50 aria-[current=page]:bg-orange-50 ${focusClass}`}
            >
              <Icon aria-hidden="true" className="size-4.5 shrink-0 text-orange-700" />
              <span className="flex-1">{t(label, labelEn)}</span>
              <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-orange-800" />
            </Link>
          </li>
        ))}
      </ul>

      <Link
        href="/products?onSale=true&sort=discount_desc"
        onClick={onClose}
        className={`flex items-center gap-3 rounded-2xl border border-orange-100 bg-linear-to-r from-orange-100 via-amber-50 to-orange-50 p-2.5 hover:border-orange-300 ${focusClass}`}
      >
        <span className="grid size-11 shrink-0 -rotate-8 place-items-center rounded-xl bg-orange-200 text-orange-800">
          <BadgePercent aria-hidden="true" className="size-6" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm leading-tight font-extrabold text-orange-950">{t("বিশেষ অফার", "Special Offers")}</span>
          <span className="mt-0.5 block text-xs font-bold text-orange-800">{t("ছাড়ের পণ্য দেখুন", "Shop the deals")}</span>
        </span>
        <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-orange-800" />
      </Link>
    </nav>
  );
}
