"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Search,
  Plus,
  CalendarDays,
  Phone,
  PencilLine,
  CheckCircle2,
  Truck,
  Printer,
  Package,
  XCircle,
  RotateCcw,
  Loader2,
  X,
} from "lucide-react";
import {
  getAdminOrders,
  bookSteadfast, checkSteadfast, resolveSteadfast,
  confirmAdminOrder,
  updateAdminOrderDeliveryCharge,
  updateAdminOrderStatus,
} from "@/services/admin.service";
import { useSettings } from "@/hooks/useSettings";
import InvoicePrint from "@/components/admin/InvoicePrint";
import OrderModal from "@/components/admin/OrderModal";
import { manualOrderSources } from "@/lib/orderSources";
import { formatDeliveryCharge, formatPrice, toBanglaDigits } from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";

const STATUS_TABS = [
  { key: "", label: "সব অর্ডার", englishLabel: "All orders" },
  { key: "PENDING", label: "পেন্ডিং", englishLabel: "Pending" },
  { key: "CONFIRMED", label: "কনফার্মড", englishLabel: "Confirmed" },
  { key: "PACKAGING", label: "প্যাকেজিং", englishLabel: "Packaging" },
  { key: "SHIPPED", label: "শিপড", englishLabel: "Shipped" },
  { key: "DELIVERED", label: "ডেলিভারড", englishLabel: "Delivered" },
  { key: "CANCELLED", label: "ক্যানসেলড", englishLabel: "Cancelled" },
  { key: "RETURNED", label: "রিটার্নড", englishLabel: "Returned" },
];

const dhakaDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });

const STATUS_BADGE = {
  PENDING: { label: "পেন্ডিং", englishLabel: "Pending", className: "bg-amber-100 text-amber-800" },
  CONFIRMED: { label: "কনফার্মড", englishLabel: "Confirmed", className: "bg-blue-100 text-blue-800" },
  PACKAGING: { label: "প্যাকেজিং", englishLabel: "Packaging", className: "bg-indigo-100 text-indigo-800" },
  SHIPPED: { label: "শিপড", englishLabel: "Shipped", className: "bg-purple-100 text-purple-800" },
  DELIVERED: { label: "ডেলিভারড", englishLabel: "Delivered", className: "bg-emerald-100 text-emerald-800" },
  CANCELLED: { label: "ক্যানসেলড", englishLabel: "Cancelled", className: "bg-red-100 text-red-700" },
  RETURNED: { label: "রিটার্নড", englishLabel: "Returned", className: "bg-gray-200 text-gray-800" },
};

// ডকুমেন্টেশন §৬(গ) অনুযায়ী বৈধ পরবর্তী স্ট্যাটাসসমূহ
const ALLOWED_NEXT = {
  PENDING: ["CANCELLED"], // CONFIRMED আলাদা confirm এন্ডপয়েন্ট দিয়ে হবে
  CONFIRMED: ["PACKAGING", "CANCELLED"],
  PACKAGING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED", "RETURNED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

const courierLabels = {
  in_review: "যাচাই চলছে", pending: "অপেক্ষমাণ", assigned: "অ্যাসাইন করা হয়েছে",
  rider_assigned: "রাইডার অ্যাসাইন হয়েছে", in_transit: "পথে", out_for_delivery: "ডেলিভারির পথে",
  delivered: "ডেলিভারি সম্পন্ন", delivered_approval_pending: "ডেলিভারি অনুমোদনের অপেক্ষায়",
  cancelled: "বাতিল", cancelled_approval_pending: "বাতিলের অনুমোদন বাকি",
  partial_delivered: "আংশিক ডেলিভারি", partial_delivered_approval_pending: "আংশিক ডেলিভারির অনুমোদন বাকি",
  hold: "স্থগিত", returned: "ফেরত", unknown: "স্ট্যাটাস অজানা",
};

function orderBadge(order) {
  const state = order.courierStatus;
  if (!state || order.status !== "SHIPPED") return STATUS_BADGE[order.status] || STATUS_BADGE.PENDING;
  const englishLabel = state.replaceAll("_", " ").replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  let className = "bg-sky-100 text-sky-800";
  if (state === "delivered") className = "bg-emerald-100 text-emerald-800";
  else if (["cancelled", "returned"].includes(state)) className = "bg-red-100 text-red-800";
  else if (["in_review", "hold", "unknown"].includes(state) || state.endsWith("pending")) className = "bg-amber-100 text-amber-900";
  return { label: Object.hasOwn(courierLabels, state) ? courierLabels[state] : englishLabel, englishLabel, className };
}

function ProductPhoto({ item }) {
  const url = item?.product?.images?.[0]?.url;
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" loading="lazy" className="size-10 shrink-0 rounded-lg object-contain" />
  ) : <Package className="size-9 shrink-0 rounded-lg bg-slate-50 p-2 text-slate-400" />;
}

function AdminOrdersContent({ openId }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();
  const formatDigits = (value) =>
    language === "en" ? String(value) : toBanglaDigits(value);

  const activeStatus = searchParams.get("status") || "";
  const todayOnly = searchParams.get("today") === "1";
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const activeQuery = searchParams.get("q") || "";
  const source = searchParams.get("source") || "";
  const searchFilter = {
    ...(activeQuery ? { q: activeQuery } : {}),
    ...(source ? { source } : {}),
  };

  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [creating, setCreating] = useState(false);
  const [shipModalOrder, setShipModalOrder] = useState(null);
  const [courierName, setCourierName] = useState("Steadfast");
  const [trackingCode, setTrackingCode] = useState("");
  const [adminNote, setAdminNote] = useState("");

  const { data: settingsRes } = useSettings();
  const settings = settingsRes?.data || null;

  const { data, dataUpdatedAt, isLoading, isError } = useQuery({
    queryKey: ["admin-orders", "list", activeStatus, searchFilter, todayOnly],
    queryFn: () =>
      getAdminOrders({
        includeCounts: 1,
        ...(todayOnly ? { today: 1 } : {}),
        ...(activeStatus ? { status: activeStatus } : {}),
        ...searchFilter,
      }),
    staleTime: 15 * 1000,
    refetchInterval: 30_000,
  });

  // Older servers only return the newest 100 rows. Show lower bounds until upgraded.
  const { data: unfiltered } = useQuery({
    queryKey: ["admin-orders", "fallback", searchFilter],
    queryFn: () => getAdminOrders(searchFilter),
    enabled: Boolean(activeStatus && data && !data.meta?.counts),
    refetchInterval: 30_000,
  });
  const rows = Array.isArray(data?.data) ? data.data : [];
  const today = dhakaDate.format(new Date());
  const isToday = (order) => dhakaDate.format(new Date(order.createdAt)) === today;
  const orders = todayOnly && !data?.meta?.counts ? rows.filter(isToday) : rows;
  const [selectedId, setSelectedId] = useState(openId);
  const selected = orders.find((row) => row.id === selectedId);
  const detail = selectedId === null ? orders[0] : selected;
  const columns = "grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:grid-cols-[1.1fr_1.25fr_1.45fr_0.75fr_0.9fr_1.1fr] items-center gap-x-2 gap-y-1 px-3";
  const sample = activeStatus ? unfiltered?.data : data?.data;
  const counts = data?.meta?.counts;
  const visibleSample = !counts && todayOnly ? sample?.filter(isToday) : sample;
  const todayCount = data?.meta?.todayCount ?? sample?.filter(isToday).length;
  const countLabel = (value, partial) =>
    value == null ? "…" : formatDigits(value) + (partial ? "+" : "");
  const totalFor = (key) => key ? counts[key] ?? 0 : Object.values(counts).reduce((a, b) => a + b, 0);
  const tabCount = (key) => {
    if (counts) {
      return formatDigits(totalFor(key));
    }
    if (key === activeStatus) return countLabel(orders.length, orders.length === 100);
    const value = key ? visibleSample?.filter((order) => order.status === key).length : visibleSample?.length;
    return countLabel(value, sample?.length === 100 && (!todayOnly || todayCount === 100));
  };

  const invalidateOrders = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
  };

  // এক ক্লিকে অর্ডার কনফার্ম (PENDING -> CONFIRMED + স্টক কমানো)
  const confirmMutation = useMutation({
    mutationFn: (id) => confirmAdminOrder(id),
    onSuccess: () => {
      toast.success(t("অর্ডার কনফার্ম হয়েছে এবং স্টক আপডেট করা হয়েছে!", "Order confirmed and stock updated!"));
      invalidateOrders();
    },
    onError: (err) => {
      toast.error(err?.message || t("অর্ডার কনফার্ম করতে সমস্যা হয়েছে।", "Could not confirm the order."));
    },
  });

  const refreshOrder = (updatedOrder) => {
    queryClient.setQueriesData({ queryKey: ["admin-orders"] }, (current) =>
      Array.isArray(current?.data)
        ? { ...current, data: current.data.map((order) => order.id === updatedOrder.id ? updatedOrder : order) }
        : current
    );
    setInvoiceOrder((order) => order?.id === updatedOrder.id ? updatedOrder : order);
    invalidateOrders();
  };

  const deliveryChargeMutation = useMutation({
    mutationFn: ({ id, freeDelivery }) => updateAdminOrderDeliveryCharge(id, freeDelivery),
    onSuccess: ({ data: updatedOrder }) => {
      refreshOrder(updatedOrder);
      toast.success(t("ডেলিভারি চার্জ আপডেট হয়েছে।", "Delivery charge updated."));
    },
    onError: (err) => {
      invalidateOrders();
      toast.error(err?.message || t("ডেলিভারি চার্জ আপডেট করা যায়নি।", "Could not update the delivery charge."));
    },
  });

  // অন্যান্য স্ট্যাটাস আপডেট
  const statusMutation = useMutation({
    mutationFn: ({ id, payload }) => updateAdminOrderStatus(id, payload),
    onSuccess: () => {
      toast.success(t("অর্ডার স্ট্যাটাস আপডেট হয়েছে!", "Order status updated!"));
      setShipModalOrder(null);
      setTrackingCode("");
      setAdminNote("");
      invalidateOrders();
    },
    onError: (err) => {
      toast.error(err?.message || t("স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।", "Could not update order status."));
    },
  });

  const updateUrl = (nextStatus, nextQ, nextToday = todayOnly, nextSource = source) => {
    setSelectedId(null);
    const params = new URLSearchParams();
    if (nextSource) params.set("source", nextSource);
    if (nextToday) params.set("today", "1");
    if (nextStatus) params.set("status", nextStatus);
    if (nextQ) params.set("q", nextQ);
    const qs = params.toString();
    router.push(qs ? `/admin/orders?${qs}` : "/admin/orders", { scroll: false });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    updateUrl(activeStatus, searchInput.trim());
  };

  const handleStatusAction = (order, nextStatus) => {
    if (nextStatus === "SHIPPED") {
      setCourierName(order.courierName || "Steadfast");
      setTrackingCode(order.trackingCode || "");
      setAdminNote(order.adminNote || "");
      setShipModalOrder(order);
      return;
    }

    if (
      (nextStatus === "CANCELLED" || nextStatus === "RETURNED") &&
      !window.confirm(
        t(
          `আপনি কি নিশ্চিত এই অর্ডারটি ${nextStatus === "CANCELLED" ? "ক্যানসেল" : "রিটার্ন"} করতে চান? (আগে স্টক কমানো থাকলে অটো ফেরত যাবে)`,
          `Are you sure you want to ${nextStatus === "CANCELLED" ? "cancel" : "return"} this order? Any deducted stock will be restored.`
        )
      )
    ) {
      return;
    }

    statusMutation.mutate({ id: order.id, payload: { status: nextStatus } });
  };

  const handleShipSubmit = (e) => {
    e.preventDefault();
    if (!shipModalOrder) return;
    statusMutation.mutate({
      id: shipModalOrder.id,
      payload: {
        status: "SHIPPED",
        courierName: courierName.trim(),
        trackingCode: trackingCode.trim(),
        adminNote: adminNote.trim(),
      },
    });
  };

  const configured = data?.meta?.steadfastConfigured;
  const check = useMutation({
    mutationFn: () => checkSteadfast(),
    retry: false,
    onSuccess: () => toast.success(t("Steadfast সংযোগ সফল", "Steadfast connected")),
    onError: (err) => toast.error(err.message),
  });
  const courier = useMutation({
    retry: false,
    mutationFn: ({ order, recovery }) => recovery
      ? resolveSteadfast(order.id, { ...recovery, invoice: order.orderNumber, checked: true })
      : bookSteadfast(order.id, order.total),
    onSuccess: ({ data: updated }) => {
      refreshOrder(updated);
      toast.success(updated.trackingCode
        ? "Steadfast #" + updated.orderNumber +
          (updated.courierConsignmentId ? " · CN " + updated.courierConsignmentId : "") +
          " · " + updated.trackingCode
        : t("বুকিং লক সরানো হয়েছে।", "Booking unlocked."));
    },
    onError: (err) => {
      invalidateOrders();
      toast.error(err.message);
    },
  });

  const isBusy = courier.isPending || confirmMutation.isPending || statusMutation.isPending || deliveryChargeMutation.isPending;

  function renderOrderDetails(order) {
    const badge = orderBadge(order);
    const review = ["SENDING", "REVIEW"].includes(order.courierBooking);
    const nextStatuses = review ? [] : ALLOWED_NEXT[order.status] || [];
    const canBook = ["CONFIRMED", "PACKAGING"].includes(order.status) &&
      !order.courierBooking && !order.trackingCode && !order.courierName;
    const freeDelivery = Number(order.deliveryCharge) === 0;

    return (
      <div
        key={order.id}
        className={(selected ? "fixed inset-0 z-40 xl:inset-auto " : "hidden xl:block ") +
          "overflow-y-auto overscroll-contain bg-white p-4 shadow-sm space-y-4 wrap-anywhere xl:sticky xl:top-4 xl:z-auto xl:max-h-[calc(100dvh-2rem)] xl:rounded-2xl xl:border xl:border-gray-200"}
        onKeyDown={(event) => { if (event.key === "Escape") setSelectedId(false); }}
      >
        {/* উপরের সারি: অর্ডার নং, স্ট্যাটাস, মোট টাকা ও ইনভয়েস বাটন */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
          <div className="flex w-full items-center gap-2 flex-wrap">
            <span className="font-bold text-gray-900 text-sm sm:text-base">
              {t("অর্ডার", "Order")} #{order.orderNumber}
            </span>
            <button type="button" aria-label={t("বন্ধ করুন", "Close")} onClick={() => setSelectedId(false)}
              className="ml-auto rounded-lg p-2 hover:bg-slate-100"><X size={18} /></button>
            <div className="basis-full" />
            <span
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${badge.className}`}
            >
              {t(badge.label, badge.englishLabel)}
            </span>
            {manualOrderSources[order.orderSource] && (
              <span className="rounded-md bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
                {t(...manualOrderSources[order.orderSource])}
              </span>
            )}
            <span className="text-xs text-gray-400">
              {order.createdAt
                ? new Date(order.createdAt).toLocaleString(language === "en" ? "en-GB" : "bn-BD")
                : ""}
            </span>
          </div>

          <div className="flex w-full items-center justify-between gap-3">
            <span className="text-base font-bold text-orange-600">
              {formatPrice(order.total, language)}
            </span>
            <button
              type="button"
              onClick={() => setInvoiceOrder(order)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 hover:border-orange-500 text-xs font-semibold text-gray-700 hover:text-orange-600 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t("ইনভয়েস", "Invoice")}</span>
            </button>
          </div>
        </div>

        {/* মাঝের অংশ: কাস্টমার তথ্য + প্রোডাক্ট আইটেম */}
        <div className="grid grid-cols-1 gap-4 text-xs sm:text-sm">
          <div className="space-y-2">
            <h3 className="font-bold">{t("ক্রেতা", "Customer")}</h3>
            <p className="font-semibold text-gray-900">{order.customerName}</p>
            <a
              href={`tel:${order.phone}`}
              className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold hover:underline"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{order.phone}</span>
            </a>
            <a href={"https://wa.me/" + order.phone.replace(/\D/g, "").replace(/^01/, "8801")}
              target="_blank" rel="noopener noreferrer" className="ml-3 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">WhatsApp</a>
            <p className="text-gray-600">
              {order.address}
              {order.area ? `, ${order.area}` : ""},{" "}
              <strong>{order.district}</strong>
            </p>
            {order.note && (
              <p className="text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md inline-block mt-1">
                {t("কাস্টমার নোট:", "Customer note:")} {order.note}
              </p>
            )}
            {order.adminNote && (
              <p className="whitespace-pre-wrap break-words rounded-lg bg-violet-50 px-3 py-2 text-violet-900">
                <strong>{t("অ্যাডমিন নোট", "Admin note")}</strong> · {order.adminNote}
              </p>
            )}
            {order.courierCheckedAt && (
              <p className="text-xs text-slate-500">
                {t("Steadfast সর্বশেষ যাচাই", "Steadfast last checked")} · {new Date(order.courierCheckedAt).toLocaleString(language === "bn" ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka" })}
              </p>
            )}
            {order.courierConsignmentId && (
              <p className="select-all rounded-lg bg-purple-50 px-3 py-2 font-bold text-purple-800">
                CN · {order.courierConsignmentId}
              </p>
            )}
            {(order.courierName || order.trackingCode) && (
              <p className="text-purple-700 font-medium pt-1">
                {t("কুরিয়ার:", "Courier:")} {order.courierName || "—"} | {t("ট্র্যাকিং:", "Tracking:")}{" "}
                <strong>{order.trackingCode || "—"}</strong>
              </p>
            )}
          </div>

          <div className="bg-gray-50 rounded-xl p-3 space-y-1.5">
            <h3 className="font-bold">{t("অর্ডারের পণ্য", "Order items")}</h3>
            {(order.items || []).map((item, idx) => (
              <div
                key={item.id || idx}
                className="flex items-center justify-between gap-2 text-xs sm:text-sm"
              >
                <ProductPhoto item={item} />
                <span className="flex-1 text-gray-800 font-medium">
                  {item.productName}
                  {item.variantName ? ` (${item.variantName})` : ""} ×{" "}
                  {formatDigits(item.quantity)}
                </span>
                <span className="font-semibold text-gray-900 shrink-0">
                  {formatPrice(item.lineTotal, language)}
                </span>
              </div>
            ))}
            {order.discount > 0 && (
              <div className="flex justify-between font-semibold text-emerald-700">
                <span>{t("ছাড়", "Discount")}</span>
                <span>−{formatPrice(order.discount, language)}</span>
              </div>
            )}
            <div className="pt-1.5 mt-1.5 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <span>{t("ডেলিভারি চার্জ", "Delivery charge")} ({order.deliveryZone})</span>
              <span>{formatDeliveryCharge(order.deliveryCharge, language)}</span>
            </div>
            {order.status === "PENDING" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => deliveryChargeMutation.mutate({ id: order.id, freeDelivery: !freeDelivery })}
                  className="min-h-8 rounded-lg border border-orange-200 px-2.5 text-xs font-semibold text-orange-800 hover:bg-orange-50 disabled:opacity-50"
                >
                  {freeDelivery
                    ? t("স্বাভাবিক চার্জ ফেরান", "Restore standard charge")
                    : t("ডেলিভারি ফ্রি করুন", "Make delivery free")}
                </button>
              </div>
            )}
          </div>
        </div>

        {canBook && configured && (
          <button type="button" disabled={isBusy} onClick={() => courier.mutate({ order })}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-700 px-3 py-3 text-sm font-bold text-white hover:bg-purple-800 disabled:opacity-60">
            {courier.isPending && courier.variables?.order.id === order.id
              ? <Loader2 size={17} className="animate-spin" /> : <Truck size={17} />}
            {t("Steadfast-এ বুক করুন", "Book Steadfast")} · COD {formatPrice(order.total, language)}
          </button>
        )}
        {review && (
          <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
            <strong>Steadfast · {order.orderNumber}</strong>
            <p>{t("বুকিং নিশ্চিত হয়নি। Steadfast প্যানেলে ইনভয়েস মিলিয়ে দেখুন।", "Booking unconfirmed. Check the invoice in the Steadfast dashboard.")}</p>
            {order.courierBooking === "SENDING" && dataUpdatedAt - Date.parse(order.updatedAt) < 60000 ? (
              <button type="button" onClick={invalidateOrders} className="font-bold underline">
                {t("এক মিনিট পর রিফ্রেশ করুন", "Refresh after one minute")}
              </button>
            ) : (
              <>
                <form className="flex gap-1" onSubmit={(e) => {
                  e.preventDefault();
                  const trackingCode = new FormData(e.currentTarget).get("trackingCode").trim();
                  if (trackingCode) courier.mutate({ order, recovery: { trackingCode } });
                }}>
                  <input name="trackingCode" required pattern="[A-Za-z0-9_\-]+" maxLength={100}
                    placeholder={t("ট্র্যাকিং কোড", "Tracking code")} className="min-w-0 flex-1 rounded-lg border bg-white p-2" />
                  <button disabled={isBusy} className="rounded-lg bg-slate-900 px-2 text-white">{t("সংযুক্ত করুন", "Link booking")}</button>
                </form>
                <button type="button" disabled={isBusy} className="font-semibold underline" onClick={() => {
                  if (window.confirm(t("Steadfast-এ এই ইনভয়েস নেই নিশ্চিত করেছেন? লক সরানো হবে।", "Verified this invoice is absent in Steadfast? Unlock without sending?"))) {
                    courier.mutate({ order, recovery: { notBooked: true } });
                  }
                }}>{t("বুকিং পাওয়া যায়নি · লক সরান", "No booking found · Unlock")}</button>
              </>
            )}
          </div>
        )}
        {order.courierBooking === "BOOKED" && (
          <div className="rounded-xl bg-purple-50 p-3 text-xs text-purple-900">
            {t("অর্ডারের স্ট্যাটাস বদলালে Steadfast বুকিং বাতিল হবে না।", "Changing order status here does not cancel the Steadfast booking.")}
          </div>
        )}

        {/* নিচের অ্যাকশন বাটন (বৈধ ট্রানজিশন অনুযায়ী) */}
        {(order.status === "PENDING" || nextStatuses.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
            {order.status === "PENDING" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => confirmMutation.mutate(order.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white text-xs sm:text-sm font-bold rounded-xl transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{t("অর্ডার কনফার্ম (স্টক কমবে)", "Confirm order (deduct stock)")}</span>
              </button>
            )}

            {order.status === "PENDING" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => setEditingOrder(order)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 sm:text-sm"
              >
                <PencilLine className="size-4" />
                {t("অর্ডার এডিট", "Edit order")}
              </button>
            )}

            {nextStatuses.includes("PACKAGING") && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStatusAction(order, "PACKAGING")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl"
              >
                <Package className="w-3.5 h-3.5" />
                <span>{t("প্যাকেজিং শুরু", "Start packaging")}</span>
              </button>
            )}

            {nextStatuses.includes("SHIPPED") && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStatusAction(order, "SHIPPED")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>{t("ম্যানুয়াল শিপিং", "Manual shipping")}</span>
              </button>
            )}

            {nextStatuses.includes("DELIVERED") && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStatusAction(order, "DELIVERED")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t("ডেলিভারি সম্পন্ন করুন", "Mark as delivered")}</span>
              </button>
            )}

            {nextStatuses.includes("CANCELLED") && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStatusAction(order, "CANCELLED")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold rounded-xl"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{t("ক্যানসেল", "Cancel")}</span>
              </button>
            )}

            {nextStatuses.includes("RETURNED") && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStatusAction(order, "RETURNED")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t("রিটার্নড", "Return")}</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* হেডার ও সার্চ */}
      <div className="flex flex-col xl:flex-row xl:flex-wrap xl:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {t("অর্ডার ম্যানেজমেন্ট", "Order management")}
          </h1>
          {configured ? (
            <button type="button" disabled={check.isPending} onClick={() => check.mutate()}
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-purple-700 hover:underline">
              <Truck size={14} /> Steadfast · {check.isPending ? "…" : t("সংযোগ পরীক্ষা", "Test connection")}
            </button>
          ) : configured === false && (
            <p className="mt-1 text-xs text-amber-700">{t("Steadfast চালু করতে সার্ভারে API ও Secret Key সেট করুন।", "Set API and Secret keys on the server to enable Steadfast.")}</p>
          )}

        </div>

        <form onSubmit={handleSearch} className="flex w-full flex-wrap items-center gap-2 xl:w-auto xl:shrink-0">
          <button type="button" onClick={() => setCreating(true)}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-4 text-sm font-bold text-white hover:bg-orange-700">
            <Plus size={18} />{t("নতুন অর্ডার", "Create order")}
          </button>
          <select aria-label={t("অর্ডারের উৎস", "Order source")} value={source}
            onChange={(e) => updateUrl(activeStatus, activeQuery, todayOnly, e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-2 text-sm sm:max-w-44 sm:flex-none">
            <option value="">{t("সব উৎস", "All sources")}</option>
            <option value="WEBSITE">{t("ওয়েবসাইট", "Website")}</option>
            {Object.entries(manualOrderSources).map(([key, labels]) =>
              <option key={key} value={key}>{t(...labels)}</option>
            )}
          </select>
          <div className="flex w-full gap-2 sm:w-72">
            <div className="relative min-w-0 flex-1">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={t("অর্ডার, CN, ফোন বা নাম...", "Order, CN, phone or name...")}
                className="w-full h-10 pl-3 pr-9 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:border-orange-500"
              />
              <Search className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
            </div>
            <button
              type="submit"
              className="px-4 h-10 bg-gray-900 hover:bg-orange-600 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              {t("খুঁজুন", "Search")}
            </button>
          </div>
        </form>
      </div>

      {/* স্ট্যাটাস ফিল্টার ট্যাব */}
      <div className="flex flex-wrap items-center gap-2 pb-1">
        <button
          type="button"
          aria-pressed={todayOnly}
          onClick={() => updateUrl("", activeQuery, !todayOnly)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors sm:text-sm motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 ${
            todayOnly
              ? "border-teal-700 bg-teal-700 text-white shadow-sm"
              : "border-teal-300 bg-teal-50 text-teal-900 hover:bg-teal-100"
          }`}
        >
          <span className="relative">
            <CalendarDays className="size-4" aria-hidden="true" />
            <span className="absolute -right-1 -top-1 size-2 rounded-full bg-emerald-400">
              <span className="block size-full rounded-full bg-emerald-400 motion-safe:animate-ping" />
            </span>
          </span>
          {t("আজকের অর্ডার", "Today’s orders")}
          <span className="rounded-full bg-teal-800 px-2 py-0.5 text-xs text-white tabular-nums">
            {countLabel(todayCount, !counts && todayCount === 100)}
          </span>
        </button>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key || "all"}
            type="button"
            onClick={() => updateUrl(tab.key, activeQuery)}
            aria-pressed={activeStatus === tab.key}
            className={`inline-flex items-center gap-2 border-b-2 px-2 py-2 text-xs sm:text-sm font-semibold transition-colors ${
              activeStatus === tab.key
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-gray-700 hover:border-orange-400"
            }`}
          >
            {t(tab.label, tab.englishLabel)}
            <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
              activeStatus === tab.key ? "bg-orange-500 text-white" :
                STATUS_BADGE[tab.key]?.className ?? "bg-slate-100 text-slate-700"
            }`}>
              {tabCount(tab.key)}
            </span>
          </button>
        ))}
      </div>

      {/* অর্ডার তালিকা */}
      {counts && totalFor(activeStatus) > orders.length && (
        <p className="text-sm text-slate-600">
          {t(
            `মোট ${formatDigits(totalFor(activeStatus))}টি অর্ডারের মধ্যে সর্বশেষ ${formatDigits(orders.length)}টি দেখানো হচ্ছে।`,
            `Showing the latest ${orders.length} of ${totalFor(activeStatus)} orders.`
          )}
        </p>
      )}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-orange-600" />
          <span>{t("অর্ডার লোড হচ্ছে...", "Loading orders...")}</span>
        </div>
      ) : isError ? (
        <p role="alert" className="text-sm text-red-700">
          {t("অর্ডার লোড করা যায়নি।", "Could not load orders.")}
        </p>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-sm text-gray-500">
          {t("কোনো অর্ডার পাওয়া যায়নি।", "No orders found.")}
        </div>
      ) : (
        <div className={detail ? "grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_350px]" : ""}>
          <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className={columns + " hidden bg-slate-50 py-3 text-xs font-semibold text-slate-600 sm:grid"}>
              <span>{t("অর্ডার", "Order")}</span>
              <span>{t("ক্রেতা", "Customer")}</span>
              <span>{t("পণ্য", "Product")}</span>
              <span>{t("মোট", "Total")}</span>
              <span>CN</span>
              <span>{t("স্ট্যাটাস", "Status")}</span>
            </div>
            {orders.map((row) => {
              const first = row.items?.[0];
              const badge = orderBadge(row);
              const active = detail?.id === row.id;
              return (
                <button key={row.id} type="button" aria-pressed={active}
                  onClick={() => setSelectedId(row.id)}
                  className={columns + " grid w-full border-t border-slate-100 py-2 text-left text-xs font-semibold transition-colors hover:bg-orange-50 " +
                    (active ? "bg-orange-50 shadow-[inset_3px_0_#f97316]" : "")}>
                  <span className="break-all font-bold">#{row.orderNumber}</span>
                  <span className="min-w-0">
                    <span className="block truncate">{row.customerName}</span>
                    <span className="block text-[11px] font-normal text-slate-500">{row.phone.replace(/(.*)....(..)$/, "$1****$2")}</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-2">
                    <ProductPhoto item={first} />
                    <span className="min-w-0">
                      <span className="block truncate">{first?.productName}</span>
                      {first && <span className="font-normal text-slate-500">× {formatDigits(first.quantity)}
                        {row.items.length > 1 && " · +" + formatDigits(row.items.length - 1)}
                      </span>}
                    </span>
                  </span>
                  <span>{formatPrice(row.total, language)}</span>
                  <span className="min-w-0 break-all font-bold tabular-nums text-purple-700">
                    <span className="sm:hidden">CN · </span>{row.courierConsignmentId || "—"}
                  </span>
                  <span className={"w-fit max-w-full wrap-anywhere rounded-xl px-2 py-1 text-[11px] " + badge.className}>
                    {t(badge.label, badge.englishLabel)}
                  </span>
                </button>
              );
            })}
          </div>
          {detail && renderOrderDetails(detail)}
        </div>
      )}

      {/* SHIPPED কুরিয়ার ও ট্র্যাকিং কোড মডাল */}
      {shipModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-bold text-gray-900 text-base">
                {t("কুরিয়ার তথ্য দিন", "Enter courier details")} ({shipModalOrder.orderNumber})
              </h3>
              <button
                type="button"
                onClick={() => setShipModalOrder(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleShipSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t("কুরিয়ারের নাম", "Courier name")}
                </label>
                <input
                  type="text"
                  required
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  placeholder={t("যেমন: Steadfast / Pathao / RedX", "e.g. Steadfast / Pathao / RedX")}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t("ট্র্যাকিং কোড / কনসাইনমেন্ট আইডি", "Tracking code / consignment ID")}
                </label>
                <input
                  type="text"
                  required
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  placeholder="যেমন: SF-984512"
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  {t("অ্যাডমিন নোট (ঐচ্ছিক)", "Admin note (optional)")}
                </label>
                <input
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder={t("অভ্যন্তরীণ নোট", "Internal note")}
                  className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShipModalOrder(null)}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-xs sm:text-sm font-semibold text-gray-700"
                >
                  {t("বাতিল", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={statusMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5"
                >
                  {statusMutation.isPending && (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  )}
                  <span>{t("শিপড কনফার্ম করুন", "Confirm shipment")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {creating && (
        <OrderModal
          settings={settings}
          onClose={() => setCreating(false)}
          onSaved={(created) => {
            setCreating(false);
            setSearchInput("");
            updateUrl("PENDING", "", false, "");
            setSelectedId(created.id);
            invalidateOrders();
            toast.success(t("অর্ডার তৈরি হয়েছে", "Order created") + " · " + created.orderNumber);
          }}
        />
      )}

      {editingOrder && (
        <OrderModal
          order={editingOrder}
          onClose={() => setEditingOrder(null)}
          onSaved={(updated) => {
            refreshOrder(updated);
            setEditingOrder(null);
            toast.success(t("পরিবর্তন সেভ হয়েছে। অর্ডারটি এখনও পেন্ডিং।", "Changes saved. The order is still pending."));
          }}
        />
      )}

      {/* প্রিন্টযোগ্য ইনভয়েস মডাল */}
      {invoiceOrder && (
        <InvoicePrint
          order={invoiceOrder}
          settings={settings}
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </div>
  );
}

function OrdersWithSelection() {
  const openId = useSearchParams().get("open");
  return <AdminOrdersContent key={openId} openId={openId} />;
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-gray-500">Loading...</div>
      }
    >
      <OrdersWithSelection />
    </Suspense>
  );
}
