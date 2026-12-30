"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Download,
  Loader2,
  Package,
  Printer,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import MetricCard from "@/components/admin/MetricCard";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { getAdminOrders } from "@/services/admin.service";
import { formatPrice, toBanglaDigits } from "@/lib/utils";
import { toast } from "sonner";

const DAY_MS = 24 * 60 * 60 * 1000;
const EMPTY_ORDERS = [];

const STATUS_META = [
  { key: "PENDING", label: "পেন্ডিং", color: "bg-amber-500" },
  { key: "CONFIRMED", label: "কনফার্মড", color: "bg-blue-500" },
  { key: "PACKAGING", label: "প্যাকেজিং", color: "bg-indigo-500" },
  { key: "SHIPPED", label: "শিপড", color: "bg-purple-500" },
  { key: "DELIVERED", label: "ডেলিভারড", color: "bg-emerald-500" },
  { key: "CANCELLED", label: "ক্যানসেলড", color: "bg-red-500" },
  { key: "RETURNED", label: "রিটার্নড", color: "bg-gray-500" },
];

function dateToInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function dateFromInput(value, endOfDay = false) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
  return date;
}

function getBucketKey(date, unit) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  if (unit === "day") return `${year}-${month}-${day}`;
  if (unit === "month") return `${year}-${month}`;
  if (unit === "year") return String(year);
  return "";
}

function makeTrend(orders, startDate, endDate, language) {
  const firstDay = new Date(startDate);
  firstDay.setHours(0, 0, 0, 0);
  const lastDay = new Date(endDate);
  lastDay.setHours(0, 0, 0, 0);
  const dayCount = Math.max(1, Math.floor((lastDay - firstDay) / DAY_MS) + 1);
  const unit = dayCount <= 31 ? "day" : dayCount <= 120 ? "week" : dayCount <= 730 ? "month" : "year";
  const bucketCount =
    unit === "day"
      ? dayCount
      : unit === "week"
      ? Math.ceil(dayCount / 7)
      : unit === "month"
      ? (lastDay.getFullYear() - firstDay.getFullYear()) * 12 +
        lastDay.getMonth() -
        firstDay.getMonth() +
        1
      : lastDay.getFullYear() - firstDay.getFullYear() + 1;

  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const date = new Date(firstDay);
    if (unit === "day") date.setDate(date.getDate() + index);
    if (unit === "week") date.setDate(date.getDate() + index * 7);
    if (unit === "month") date.setMonth(date.getMonth() + index, 1);
    if (unit === "year") date.setFullYear(date.getFullYear() + index, 0, 1);

    return {
      date,
      key: unit === "week" ? `week-${index}` : getBucketKey(date, unit),
      orders: 0,
      revenue: 0,
    };
  });

  for (const order of orders) {
    const orderDate = new Date(order.createdAt);
    if (Number.isNaN(orderDate.getTime())) continue;

    let index;
    if (unit === "day") {
      const orderDay = new Date(orderDate);
      orderDay.setHours(0, 0, 0, 0);
      index = Math.floor((orderDay - firstDay) / DAY_MS);
    } else if (unit === "week") {
      const orderDay = new Date(orderDate);
      orderDay.setHours(0, 0, 0, 0);
      index = Math.floor((orderDay - firstDay) / (7 * DAY_MS));
    } else if (unit === "month") {
      index =
        (orderDate.getFullYear() - firstDay.getFullYear()) * 12 +
        orderDate.getMonth() -
        firstDay.getMonth();
    } else {
      index = orderDate.getFullYear() - firstDay.getFullYear();
    }

    const bucket = buckets[index];
    if (!bucket) continue;
    bucket.orders += 1;
    if (order.status === "DELIVERED") {
      bucket.revenue += Number(order.total) || 0;
    }
  }

  return buckets.map((bucket) => ({
    ...bucket,
    label: bucket.date.toLocaleDateString(language === "en" ? "en-GB" : "bn-BD", {
      ...(unit === "year"
        ? { year: "numeric" }
        : unit === "month"
        ? { month: "short", year: "2-digit" }
        : { day: "numeric", month: "short" }),
    }),
  }));
}

function TrendChart({ title, data, metric, color, valueLabel }) {
  const { t, language } = useLanguage();
  const width = 600;
  const height = 220;
  const padding = { top: 16, right: 36, bottom: 38, left: 78 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const values = data.map((item) => item[metric]);
  const maxValue = values.reduce((max, value) => Math.max(max, value), 1);
  const points = data.map((item, index) => ({
    item,
    x: padding.left + (data.length <= 1 ? chartWidth / 2 : (index / (data.length - 1)) * chartWidth),
    y: padding.top + chartHeight - (item[metric] / maxValue) * chartHeight,
  }));
  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padding.top + chartHeight} L ${points[0].x} ${padding.top + chartHeight} Z`
      : "";
  const intervals = Math.min(5, data.length - 1);
  const labels = new Set(Array.from({ length: intervals + 1 }, (_, i) =>
    Math.round(i * (data.length - 1) / (intervals || 1))
  ));
  const steps = Math.min(4, maxValue);

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-gray-900 sm:text-base">{title}</h3>
        <span className="text-[11px] text-gray-500">{valueLabel}</span>
      </div>
      {data.length === 0 ? (
        <p className="py-12 text-center text-sm text-gray-500">{t("এই সময়ের কোনো ডেটা নেই।", "No data for this period.")}</p>
      ) : (
        <div className="w-full overflow-hidden">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full"
            role="img"
            aria-label={title}
          >
            <defs>
              <linearGradient id={`fill-${metric}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.25" />
                <stop offset="100%" stopColor={color} stopOpacity="0.025" />
              </linearGradient>
            </defs>
            {Array.from({ length: steps + 1 }, (_, i) => {
              const fraction = i / steps;
              const y = padding.top + chartHeight * fraction;
              const value = Math.round(maxValue * (1 - fraction));
              return (
                <g key={fraction}>
                  <line
                    x1={padding.left}
                    y1={y}
                    x2={width - padding.right}
                    y2={y}
                    stroke="#e5e7eb"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={padding.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="14"
                    fill="#6b7280"
                  >
                    {value.toLocaleString(language === "en" ? "en-IN" : "bn-BD")}
                  </text>
                </g>
              );
            })}
            <g className="admin-trend">
              <path d={areaPath} fill={`url(#fill-${metric})`} />
              <path
                d={linePath}
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {points.map((point, index) => (
                <g key={point.item.key}>
                  <circle cx={point.x} cy={point.y} r="4" fill={color}>
                    <title>
                      {point.item.label}:{" "}
                      {metric === "revenue"
                        ? formatPrice(point.item[metric], language)
                        : t(toBanglaDigits(point.item[metric]), point.item[metric])}
                    </title>
                  </circle>
                  {labels.has(index) && (
                    <text
                      x={point.x}
                      y={height - 12}
                      textAnchor="middle"
                      fontSize="14"
                      fill="#6b7280"
                    >
                      {point.item.label}
                    </text>
                  )}
                </g>
              ))}
            </g>
          </svg>
        </div>
      )}
    </section>
  );
}

export default function ReportsAnalytics() {
  const { t, language } = useLanguage();
  const now = new Date();
  const today = dateToInputValue(now);
  const initialStart = new Date(now);
  initialStart.setDate(initialStart.getDate() - 29);
  const [range, setRange] = useState("30");
  const [customStart, setCustomStart] = useState(() => dateToInputValue(initialStart));
  const [customEnd, setCustomEnd] = useState(() => dateToInputValue(now));

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-orders", "", ""],
    queryFn: () => getAdminOrders(),
    staleTime: 15 * 1000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
  const orders = Array.isArray(data?.data) ? data.data : EMPTY_ORDERS;

  const period = useMemo(() => {
    const end = dateFromInput(range === "custom" ? customEnd : today, true);
    if (!end) return null;

    let start;
    if (range === "custom") {
      start = dateFromInput(customStart);
    } else {
      start = new Date(end);
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - Number(range) + 1);
    }
    return start ? { start, end, isValid: start <= end } : null;
  }, [range, customStart, customEnd, today]);

  const reportOrders = useMemo(() => {
    if (!period?.isValid) return [];
    return orders
      .filter((order) => {
        const createdAt = new Date(order.createdAt);
        return (
          !Number.isNaN(createdAt.getTime()) &&
          createdAt >= period.start &&
          createdAt <= period.end
        );
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders, period]);

  const analytics = useMemo(() => {
    const deliveredOrders = reportOrders.filter((order) => order.status === "DELIVERED");
    const deliveredRevenue = deliveredOrders.reduce(
      (sum, order) => sum + (Number(order.total) || 0),
      0
    );
    const statusCounts = STATUS_META.map((status) => ({
      ...status,
      count: reportOrders.filter((order) => order.status === status.key).length,
    }));

    const productsById = new Map();
    for (const order of deliveredOrders) {
      for (const item of Array.isArray(order.items) ? order.items : []) {
        const name = item.productName || item.name || "অজানা পণ্য";
        const key = item.productId || item.product?.id || name;
        const quantity = Number(item.quantity) || 0;
        const lineTotal =
          Number(item.lineTotal) ||
          (Number(item.price ?? item.unitPrice) || 0) * quantity;
        const current = productsById.get(key) || { name, quantity: 0, revenue: 0 };
        current.quantity += quantity;
        current.revenue += lineTotal;
        productsById.set(key, current);
      }
    }

    return {
      deliveredOrders: deliveredOrders.length,
      deliveredRevenue,
      averageOrderValue: deliveredOrders.length
        ? deliveredRevenue / deliveredOrders.length
        : 0,
      statusCounts,
      topProducts: [...productsById.values()]
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5),
      trend: period?.isValid ? makeTrend(reportOrders, period.start, period.end, language) : [],
    };
  }, [reportOrders, period, language]);

  const downloadCsv = () => {
    if (reportOrders.length === 0) return;
    const rows = [
      ["অর্ডার নম্বর", "তারিখ", "স্ট্যাটাস", "পণ্যের সংখ্যা", "মোট"],
      ...reportOrders.map((order) => [
        order.orderNumber || "",
        order.createdAt ? dateToInputValue(new Date(order.createdAt)) : "",
        order.status,
        (Array.isArray(order.items) ? order.items : []).reduce(
          (sum, item) => sum + (Number(item.quantity) || 0),
          0
        ),
        Number(order.total) || 0,
      ]),
    ];
    const csv = `\uFEFF${rows
      .map((row) =>
        row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `asokini-orders-${dateToInputValue(period.end)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadPdf = () => {
    if (reportOrders.length === 0 || !period?.isValid) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("PDF রিপোর্ট খুলতে পপ-আপ অনুমতি দিন।");
      return;
    }

    const printRows = reportOrders
      .map((order) => {
        const itemCount = (Array.isArray(order.items) ? order.items : []).reduce(
          (sum, item) => sum + (Number(item.quantity) || 0),
          0
        );
        const createdAt = order.createdAt
          ? new Date(order.createdAt).toLocaleDateString("bn-BD")
          : "";
        return `<tr>
          <td>${escapeHtml(order.orderNumber || "")}</td>
          <td>${escapeHtml(createdAt)}</td>
          <td>${escapeHtml(order.status || "")}</td>
          <td class="number">${escapeHtml(toBanglaDigits(itemCount))}</td>
          <td class="number">${escapeHtml(formatPrice(Number(order.total) || 0))}</td>
        </tr>`;
      })
      .join("");
    const statusRows = analytics.statusCounts
      .map(
        (status) =>
          `<tr><td>${escapeHtml(status.label)}</td><td class="number">${escapeHtml(
            toBanglaDigits(status.count)
          )}</td></tr>`
      )
      .join("");
    const productRows = analytics.topProducts
      .map(
        (product) =>
          `<tr><td>${escapeHtml(product.name)}</td><td class="number">${escapeHtml(
            formatPrice(product.revenue)
          )}</td><td class="number">${escapeHtml(toBanglaDigits(product.quantity))}</td></tr>`
      )
      .join("");
    const startLabel = period.start.toLocaleDateString("bn-BD");
    const endLabel = period.end.toLocaleDateString("bn-BD");

    printWindow.opener = null;
    printWindow.document.open();
    printWindow.document.write(`<!doctype html>
      <html lang="bn">
        <head>
          <meta charset="utf-8">
          <title>Asokini sales report ${dateToInputValue(period.end)}</title>
          <style>
            body { color: #111827; font: 14px Arial, sans-serif; margin: 32px; }
            h1, h2 { margin: 0 0 12px; }
            h1 { font-size: 22px; }
            h2 { font-size: 16px; margin-top: 24px; }
            p { color: #4b5563; margin: 0 0 16px; }
            .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
            .card { border: 1px solid #d1d5db; border-radius: 8px; padding: 12px; }
            .label { color: #4b5563; display: block; font-size: 12px; margin-bottom: 6px; }
            .value { font-size: 17px; font-weight: bold; }
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; }
            th { background: #f3f4f6; }
            .number { text-align: right; white-space: nowrap; }
            @media print { body { margin: 12mm; } }
            @media (max-width: 700px) { .summary { grid-template-columns: repeat(2, 1fr); } }
          </style>
        </head>
        <body>
          <h1>সেলস রিপোর্ট</h1>
          <p>সময়কাল: ${escapeHtml(startLabel)} – ${escapeHtml(endLabel)}</p>
          <div class="summary">
            <div class="card"><span class="label">মোট অর্ডার</span><span class="value">${escapeHtml(
              toBanglaDigits(totalOrders)
            )}</span></div>
            <div class="card"><span class="label">ডেলিভারি সম্পন্ন</span><span class="value">${escapeHtml(
              toBanglaDigits(analytics.deliveredOrders)
            )}</span></div>
            <div class="card"><span class="label">সম্পন্ন বিক্রি</span><span class="value">${escapeHtml(
              formatPrice(analytics.deliveredRevenue)
            )}</span></div>
            <div class="card"><span class="label">গড় অর্ডার মূল্য</span><span class="value">${escapeHtml(
              formatPrice(analytics.averageOrderValue)
            )}</span></div>
          </div>
          <h2>অর্ডার তালিকা</h2>
          <table>
            <thead><tr><th>অর্ডার নম্বর</th><th>তারিখ</th><th>স্ট্যাটাস</th><th class="number">পণ্যের সংখ্যা</th><th class="number">মোট</th></tr></thead>
            <tbody>${printRows}</tbody>
          </table>
          <h2>অর্ডার স্ট্যাটাস</h2>
          <table><thead><tr><th>স্ট্যাটাস</th><th class="number">অর্ডার</th></tr></thead><tbody>${statusRows}</tbody></table>
          ${
            productRows
              ? `<h2>শীর্ষ পণ্য (ডেলিভারি সম্পন্ন)</h2>
                <table><thead><tr><th>পণ্য</th><th class="number">বিক্রি</th><th class="number">পরিমাণ</th></tr></thead><tbody>${productRows}</tbody></table>`
              : ""
          }
        </body>
      </html>`);
    printWindow.document.close();
    printWindow.requestAnimationFrame(() => {
      printWindow.focus();
      printWindow.print();
    });
  };

  const totalOrders = reportOrders.length;
  const maxStatusCount = Math.max(1, ...analytics.statusCounts.map((status) => status.count));

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">{t("রিপোর্ট ও অ্যানালিটিক্স", "Reports & analytics")}</h2>
            <p className="text-xs text-gray-500">
              {orders.length === 100
                ? t("রিপোর্টে শুধু সর্বশেষ ১০০টি অর্ডার বিবেচিত হয়েছে।", "Reports use only the latest 100 orders.")
                : t("অর্ডার, বিক্রি ও পণ্যের পারফরম্যান্স", "Orders, sales and product performance")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 items-center gap-2 max-sm:[&>*]:justify-center sm:flex sm:flex-wrap">
          <label htmlFor="analytics-range" className="sr-only">
            {t("রিপোর্টের সময়সীমা", "Report period")}
          </label>
          <select
            id="analytics-range"
            value={range}
            onChange={(event) => setRange(event.target.value)}
            className="col-span-2 h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-medium text-gray-700"
          >
            <option value="7">{t("শেষ ৭ দিন", "Last 7 days")}</option>
            <option value="30">{t("শেষ ৩০ দিন", "Last 30 days")}</option>
            <option value="90">{t("শেষ ৯০ দিন", "Last 90 days")}</option>
            <option value="365">{t("শেষ ১২ মাস", "Last 12 months")}</option>
            <option value="custom">{t("কাস্টম সময়সীমা", "Custom dates")}</option>
          </select>
          <button
            type="button"
            onClick={downloadCsv}
            disabled={isLoading || reportOrders.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-300 px-3 text-xs font-semibold text-gray-700 transition-colors hover:border-orange-400 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {t("CSV রিপোর্ট", "CSV report")}
          </button>
          <button
            type="button"
            onClick={downloadPdf}
            disabled={isLoading || reportOrders.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-300 px-3 text-xs font-semibold text-gray-700 transition-colors hover:border-orange-400 hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Printer className="h-3.5 w-3.5" />
            {t("PDF রিপোর্ট", "PDF report")}
          </button>
        </div>

        {range === "custom" && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:justify-end">
            <label className="text-xs text-gray-500">
              {t("থেকে", "From")}{" "}
              <input
                type="date"
                value={customStart}
                max={customEnd}
                onChange={(event) => setCustomStart(event.target.value)}
                className="h-9 rounded-lg border border-gray-300 px-2 text-xs text-gray-700"
              />
            </label>
            <label className="text-xs text-gray-500">
              {t("পর্যন্ত", "To")}{" "}
              <input
                type="date"
                value={customEnd}
                min={customStart}
                max={dateToInputValue(new Date())}
                onChange={(event) => setCustomEnd(event.target.value)}
                className="h-9 rounded-lg border border-gray-300 px-2 text-xs text-gray-700"
              />
            </label>
          </div>
        )}
      </div>

      {isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {t("রিপোর্টের অর্ডার ডেটা লোড করা যায়নি। আবার চেষ্টা করুন।", "Could not load the report. Please try again.")}
        </div>
      )}

      {!period?.isValid && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          {t("শুরুর তারিখ শেষ তারিখের পরে হতে পারবে না।", "Start date cannot be after the end date.")}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          {
            label: t("এই সময়ের মোট অর্ডার", "Total orders"),
            value: t(toBanglaDigits(totalOrders), String(totalOrders)),
            icon: ShoppingBag,
            tone: "blue",
          },
          {
            label: t("ডেলিভারি সম্পন্ন", "Delivered orders"),
            value: t(toBanglaDigits(analytics.deliveredOrders), String(analytics.deliveredOrders)),
            icon: Package,
            tone: "green",
          },
          {
            label: t("সম্পন্ন বিক্রি", "Delivered sales"),
            value: formatPrice(analytics.deliveredRevenue, language),
            icon: TrendingUp,
            tone: "orange",
          },
          {
            label: t("গড় অর্ডার মূল্য", "Average order value"),
            value: formatPrice(analytics.averageOrderValue, language),
            icon: BarChart3,
            tone: "purple",
          },
        ].map((card, index) => (
          <MetricCard key={card.tone} {...card} index={index} loading={isLoading} compact />
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white p-12 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin text-orange-600" />
          {t("রিপোর্টের ডেটা লোড হচ্ছে...", "Loading report…")}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TrendChart
              key={`revenue-${range}-${customStart}-${customEnd}`}
              title={t("ডেলিভারি সম্পন্ন বিক্রির ট্রেন্ড", "Delivered sales trend")}
              data={analytics.trend}
              metric="revenue"
              color="#ea580c"
              valueLabel={t("৳ (শুধু ডেলিভারড অর্ডার)", "৳ · Delivered only")}
            />
            <TrendChart
              key={`orders-${range}-${customStart}-${customEnd}`}
              title={t("অর্ডার সংখ্যার ট্রেন্ড", "Order volume")}
              data={analytics.trend}
              metric="orders"
              color="#2563eb"
              valueLabel={t("টি অর্ডার", "Orders")}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-5">
              <h3 className="mb-4 text-sm font-bold text-gray-900 sm:text-base">
                {t("অর্ডার স্ট্যাটাস রিপোর্ট", "Orders by status")}
              </h3>
              <div className="space-y-3">
                {analytics.statusCounts.map((status) => (
                  <div key={status.key} className="grid grid-cols-[90px_1fr_34px] items-center gap-2">
                    <span className="text-xs text-gray-600">{t(status.label, status.key[0] + status.key.slice(1).toLowerCase())}</span>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 ${status.color}`}
                        style={{
                          width: `${totalOrders ? (status.count / maxStatusCount) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <span className="text-right text-xs font-semibold text-gray-800">
                      {t(toBanglaDigits(status.count), status.count)}
                    </span>
                  </div>
                ))}
                {totalOrders === 0 && (
                  <p className="pt-2 text-center text-xs text-gray-500">
                    {t("নির্বাচিত সময়ে কোনো অর্ডার নেই।", "No orders during this period.")}
                  </p>
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
              <div className="border-b border-gray-100 px-4 py-4 sm:px-5">
                <h3 className="text-sm font-bold text-gray-900 sm:text-base">
                  {t("শীর্ষ ৫ পণ্য (ডেলিভারি সম্পন্ন)", "Top 5 products sold (delivered)")}
                </h3>
              </div>
              {analytics.topProducts.length === 0 ? (
                <p className="p-8 text-center text-sm text-gray-500">
                  {t("নির্বাচিত সময়ে ডেলিভারি সম্পন্ন পণ্যের ডেটা নেই।", "No delivered products during this period.")}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-gray-50 text-gray-500">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">{t("পণ্য", "Product")}</th>
                        <th className="px-4 py-2.5 text-right font-medium">{t("বিক্রি", "Sales")}</th>
                        <th className="px-4 py-2.5 text-right font-medium">{t("পরিমাণ", "Units")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {analytics.topProducts.map((product) => (
                        <tr key={product.name}>
                          <td className="max-w-[200px] truncate px-4 py-3 font-medium text-gray-800">
                            {product.name}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-gray-800">
                            {formatPrice(product.revenue, language)}
                          </td>
                          <td className="px-4 py-3 text-right text-gray-600">
                            {t(toBanglaDigits(product.quantity), product.quantity)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
