import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import ShopClientExtras from "@/components/shared/ShopClientExtras";
import LanguageToggle from "@/components/shared/LanguageToggle";
import { getSettingsServer } from "@/services/category.service";
import { DEFAULT_DELIVERY_CHARGES } from "@/lib/utils";

const DEFAULT_SETTINGS = {
  siteName: "asokini.com",
  phone: "01339909035",
  whatsapp: "01339909035",
  messengerUrl: "https://m.me/asokini",
  ...DEFAULT_DELIVERY_CHARGES,
  popupEnabled: true,
};

async function fetchSafeSettings() {
  try {
    const data = await getSettingsServer();
    return data ? { ...DEFAULT_SETTINGS, ...data } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default async function ShopLayout({ children }) {
  const settings = await fetchSafeSettings();

  return (
    <div className="min-h-dvh flex flex-col pb-[calc(3.5rem+1px+env(safe-area-inset-bottom))] md:pb-0">
      <Navbar settings={settings} />

      <main className="flex-1 w-full">{children}</main>

      <Footer settings={settings} />

      <div className="fixed left-0 top-1/2 z-30 -translate-y-1/2">
        <LanguageToggle className="rounded-l-none [&>button]:h-8 [&>button]:min-w-7 [&>button]:px-1 [&>button]:text-[11px]" />
      </div>

      {/* মোবাইল ফিক্সড নেভবার ও ফ্লোটিং চ্যাট */}
      <MobileBottomNav settings={settings} />

      {/* কার্ট ড্রয়ার, সেলস পপআপ ও পিক্সেল */}
      <ShopClientExtras settings={settings} />
    </div>
  );
}
