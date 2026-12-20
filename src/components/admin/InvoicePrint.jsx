"use client";

import { useRef } from "react";
import { Printer, X } from "lucide-react";
import { formatDeliveryCharge, formatPrice, toBanglaDigits } from "@/lib/utils";

export default function InvoicePrint({ order, settings, onClose }) {
  const printAreaRef = useRef(null);

  if (!order) return null;

  const siteName = settings?.siteName || "asokini.com";
  const sitePhone = settings?.phone || "";
  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString("bn-BD", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  const handlePrint = async () => {
    const content = printAreaRef.current?.innerHTML;
    if (!content) return;

    const stylesheets = Array.from(
      document.head.querySelectorAll('link[rel="stylesheet"]')
    )
      .map((link) => `<link rel="stylesheet" href="${link.href}" />`)
      .join("\n");
    const inlineStyles = Array.from(document.head.querySelectorAll("style"))
      .map((style) => style.outerHTML)
      .join("\n");

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="bn" class="${document.documentElement.className}">
        <head>
          <meta charset="utf-8" />
          <title>Invoice - ${order.orderNumber}</title>
          ${stylesheets}
          ${inlineStyles}
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { font-family: var(--font-anek-bangla), Arial, sans-serif; color: #111; padding: 24px; font-size: 13px; line-height: 1.5; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 16px; }
            .brand { font-size: 22px; font-weight: bold; }
            .meta { text-align: right; font-size: 12px; }
            .box-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
            .box { border: 1px solid #ddd; padding: 10px; border-radius: 6px; }
            .box-title { font-size: 11px; font-weight: bold; text-transform: uppercase; color: #555; margin-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background: #f3f4f6; font-size: 12px; }
            .text-right { text-align: right; }
            .summary { width: 260px; margin-left: auto; }
            .summary-row { display: flex; justify-content: space-between; padding: 4px 0; }
            .summary-total { border-top: 2px solid #111; margin-top: 6px; padding-top: 6px; font-size: 15px; font-weight: bold; }
            .footer { margin-top: 24px; text-align: center; font-size: 11px; color: #555; border-top: 1px dashed #ccc; padding-top: 10px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body class="${document.body.className}">${content}</body>
      </html>
    `);
    doc.close();

    await doc.fonts.ready;
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => document.body.removeChild(iframe), 500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-auto">
        {/* মডাল টপবার */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-200 bg-gray-50">
          <h3 className="font-bold text-gray-900 text-sm sm:text-base">
            ইনভয়েস প্রিভিউ — {order.orderNumber}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট করুন</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="p-1.5 text-gray-500 hover:text-gray-800 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* প্রিন্টযোগ্য ইনভয়েস বডি */}
        <div className="p-5 sm:p-7 max-h-[80vh] overflow-y-auto">
          <div ref={printAreaRef}>
            {/* হেডার */}
            <div className="header flex justify-between items-start border-b-2 border-gray-900 pb-3 mb-4">
              <div>
                <div className="brand text-xl font-bold text-gray-900">{siteName}</div>
                {sitePhone && <p className="text-xs text-gray-600">ফোন: {sitePhone}</p>}
                <p className="text-xs text-gray-600">পেমেন্ট: Cash on Delivery (COD)</p>
              </div>
              <div className="meta text-right text-xs text-gray-700">
                <p className="font-bold text-sm text-gray-900">INVOICE</p>
                <p>অর্ডার নং: <strong>{order.orderNumber}</strong></p>
                <p>তারিখ: {orderDate}</p>
              </div>
            </div>

            {/* কাস্টমার ও কুরিয়ার তথ্য */}
            <div className="box-grid grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 text-xs sm:text-sm">
              <div className="box border border-gray-200 rounded-lg p-3">
                <div className="box-title text-[11px] font-bold text-gray-500 uppercase mb-1">
                  কাস্টমারের তথ্য
                </div>
                <p className="font-bold text-gray-900">{order.customerName}</p>
                <p className="text-gray-700">ফোন: <strong>{order.phone}</strong></p>
                <p className="text-gray-700">
                  ঠিকানা: {order.address}
                  {order.area ? `, ${order.area}` : ""}, {order.district}
                </p>
                {order.note && (
                  <p className="text-gray-600 mt-1">নোট: {order.note}</p>
                )}
              </div>

              <div className="box border border-gray-200 rounded-lg p-3">
                <div className="box-title text-[11px] font-bold text-gray-500 uppercase mb-1">
                  ডেলিভারি ও কুরিয়ার
                </div>
                <p className="text-gray-700">
                  জোন: {order.deliveryZone === "DHAKA" ? "ঢাকার ভেতরে" : "ঢাকার বাইরে"}
                </p>
                <p className="text-gray-700">স্ট্যাটাস: <strong>{order.status}</strong></p>
                {order.courierName && (
                  <p className="text-gray-700">কুরিয়ার: {order.courierName}</p>
                )}
                {order.trackingCode && (
                  <p className="text-gray-700">
                    ট্র্যাকিং কোড: <strong>{order.trackingCode}</strong>
                  </p>
                )}
              </div>
            </div>

            {/* প্রোডাক্ট টেবিল */}
            <table className="w-full border-collapse border border-gray-200 text-xs sm:text-sm mb-4">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-200 p-2 text-left">পণ্যের নাম</th>
                  <th className="border border-gray-200 p-2 text-right">দর</th>
                  <th className="border border-gray-200 p-2 text-right">পরিমাণ</th>
                  <th className="border border-gray-200 p-2 text-right">মোট</th>
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((item, idx) => (
                  <tr key={item.id || idx}>
                    <td className="border border-gray-200 p-2">
                      <span className="font-medium text-gray-900">{item.productName}</span>
                      {item.variantName && (
                        <span className="block text-xs text-gray-500">
                          ভ্যারিয়েন্ট: {item.variantName}
                        </span>
                      )}
                    </td>
                    <td className="border border-gray-200 p-2 text-right">
                      {formatPrice(item.unitPrice)}
                    </td>
                    <td className="border border-gray-200 p-2 text-right">
                      {toBanglaDigits(item.quantity)}
                    </td>
                    <td className="border border-gray-200 p-2 text-right font-semibold">
                      {formatPrice(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* মোট টাকার হিসাব */}
            <div className="summary w-64 ml-auto text-sm space-y-1">
              <div className="summary-row flex justify-between text-gray-700">
                <span>সাবটোটাল:</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="summary-row flex justify-between text-emerald-700">
                  <span>ছাড়</span>
                  <span>−{formatPrice(order.discount)}</span>
                </div>
              )}
              <div className="summary-row flex justify-between text-gray-700">
                <span>ডেলিভারি চার্জ:</span>
                <span>{formatDeliveryCharge(order.deliveryCharge)}</span>
              </div>
              <div className="summary-row summary-total flex justify-between font-bold text-base text-gray-900 border-t-2 border-gray-900 pt-1.5 mt-1.5">
                <span>সর্বমোট (COD):</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>

            <div className="footer mt-6 pt-3 border-t border-dashed border-gray-300 text-center text-xs text-gray-500">
              {siteName}-এর সাথে শপিং করার জন্য ধন্যবাদ! পণ্য হাতে পেয়ে যাচাই করে নিন।
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
