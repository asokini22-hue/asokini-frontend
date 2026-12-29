"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellRing, X } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { createOrderTracker, orderAlertUrl } from "@/lib/orderAlerts.mjs";
import { formatPrice, toBanglaDigits } from "@/lib/utils";
import { getAdminOrders } from "@/services/admin.service";

const OrderAlerts = createContext(null);

function alertTitle(count, t) {
  return count === 1
    ? t("নতুন অর্ডার এসেছে!", "New order received!")
    : t(`${toBanglaDigits(count)}টি নতুন অর্ডার এসেছে!`, `${count} new orders!`);
}

export function useOrderAlerts() {
  return useContext(OrderAlerts);
}

async function fetchToday({ signal }) {
  const result = await getAdminOrders({ today: 1 }, signal);
  if (!Array.isArray(result?.data)) throw new Error("Invalid orders response");
  return result.data.map(({ id, orderNumber, createdAt, total }) => ({
    id, orderNumber, createdAt, total,
  }));
}

export function OrderAlertProvider({ children, adminId }) {
  const { t } = useLanguage();
  const router = useRouter();
  const client = useQueryClient();
  const [track] = useState(createOrderTracker);
  const [alerts, setAlerts] = useState([]);
  const preference = `asokini-order-alerts:${adminId}`;
  const [desktop, setDesktop] = useState(() => {
    try {
      return Notification.permission === "granted" && sessionStorage.getItem(preference) === "on";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (desktop) sessionStorage.setItem(preference, "on");
      else sessionStorage.removeItem(preference);
    } catch {
      // The toggle still works for the current page if storage is blocked.
    }
  }, [desktop, preference]);

  const { isError, error } = useQuery({
    queryKey: ["admin-order-alerts", adminId],
    queryFn: async ({ signal }) => {
      const orders = await fetchToday({ signal });
      signal.throwIfAborted();
      const incoming = track(orders);
      if (incoming.length) notify(incoming);
      return orders;
    },
    gcTime: 0,
    staleTime: 0,
    refetchInterval: 15_000,
    refetchIntervalInBackground: desktop,
    refetchOnWindowFocus: true,
    retry: false,
  });

  useEffect(() => {
    if (error?.status === 401 || error?.status === 403) {
      client.invalidateQueries({ queryKey: ["admin-me"] });
    }
  }, [error, client]);

  function dismiss(id) {
    setAlerts((current) => current.filter((order) => order.id !== id));
  }

  function notify(incoming) {
    setAlerts((current) => [...incoming, ...current].slice(0, 100));
    client.invalidateQueries({ queryKey: ["admin-dashboard"] });
    client.invalidateQueries({ queryKey: ["admin-orders"] });

    if (desktop && document.hidden) {
      const newest = incoming[0];
      try {
        const notification = new Notification(alertTitle(incoming.length, t), {
          body: `asokini · #${newest.orderNumber}`,
          tag: `asokini-${newest.id}`,
        });
        notification.onclick = () => {
          notification.close();
          window.focus();
          router.push(orderAlertUrl(newest));
          dismiss(newest.id);
        };
      } catch {
        setDesktop(false);
        toast.error(t("ব্রাউজারে নোটিফিকেশন দেখানো যাচ্ছে না।", "Browser notifications are unavailable."), { position: "bottom-center" });
      }
    }
  }

  async function toggleDesktop() {
    if (desktop) {
      setDesktop(false);
      return;
    }
    try {
      if (await Notification.requestPermission() === "granted") {
        setDesktop(true);
        toast.success(t("অন্য ট্যাবে থাকলেও অর্ডারের নোটিফিকেশন পাবেন।", "Order alerts are on while you work in another tab."), { position: "bottom-center" });
        return;
      }
    } catch {
      // Some browsers expose the API but do not support desktop notifications.
    }
    toast.info(t("ব্রাউজারে নোটিফিকেশন চালু হয়নি। প্যানেলে অ্যালার্ট পাবেন।", "Browser notifications are off. In-app alerts are still active."), { position: "bottom-center" });
  }

  return (
    <OrderAlerts.Provider value={{ alerts, dismiss, desktop, toggleDesktop, isError }}>
      {children}
    </OrderAlerts.Provider>
  );
}

export function DesktopAlertToggle() {
  const { desktop, toggleDesktop } = useOrderAlerts();
  const { t } = useLanguage();
  const label = desktop
    ? t("ব্রাউজার নোটিফিকেশন বন্ধ করুন", "Turn off browser notifications")
    : t("ব্রাউজার নোটিফিকেশন চালু করুন", "Turn on browser notifications");
  return (
    <button type="button" onClick={toggleDesktop} title={label} aria-label={label} aria-pressed={desktop}
      className="grid size-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-xs transition-colors hover:border-orange-400 hover:text-orange-600 aria-pressed:border-emerald-200 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-700">
      {desktop ? <BellRing size={18} /> : <Bell size={18} />}
    </button>
  );
}

export function OrderBanner({ floating = false }) {
  const { t, language } = useLanguage();
  const { alerts, dismiss } = useOrderAlerts();
  const order = alerts[0];
  const time = order && new Date(order.createdAt);
  return (
    <div role="status" aria-live="polite" aria-atomic="true"
      className={floating
        ? "fixed inset-x-3 top-16 z-30 sm:left-auto sm:w-[30rem] lg:top-5"
        : "sticky top-16 z-10 empty:hidden lg:top-3"}>
      {order && (
        <div key={order.id} className="order-banner flex items-center gap-2 rounded-2xl border border-slate-200 border-l-4 border-l-emerald-600 bg-white px-2.5 py-3 shadow-md shadow-slate-900/10 sm:gap-4 sm:px-5">
          <div className="hidden shrink-0 text-emerald-600 min-[360px]:block sm:border-r sm:border-slate-200 sm:pr-4">
            <BellRing className="order-bell size-5 fill-emerald-600 sm:size-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold leading-tight text-slate-950 sm:text-lg">
              {alertTitle(alerts.length, t)}
            </p>
            <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-slate-600 sm:text-sm">
              <span className="wrap-anywhere">#{order.orderNumber}</span>
              <span>·</span><span>{formatPrice(order.total, language)}</span>
              <time dateTime={order.createdAt} className="hidden sm:inline">
                · {time.toLocaleTimeString(language === "en" ? "en-US" : "bn-BD", {
                  timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit",
                })}
              </time>
            </p>
          </div>
          <Link href={orderAlertUrl(order)} onNavigate={() => dismiss(order.id)}
            className="shrink-0 rounded-xl bg-emerald-700 px-2 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 sm:px-5 sm:text-sm">
            {t("অর্ডার দেখুন", "View order")}
          </Link>
          <button type="button" onClick={() => dismiss(order.id)} aria-label={t("নোটিফিকেশন সরান", "Dismiss notification")}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900">
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
