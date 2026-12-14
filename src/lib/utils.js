import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export const DEFAULT_DELIVERY_CHARGES = {
  deliveryChargeDhaka: 70,
  deliveryChargeOutside: 130,
};

// Shadcn UI ক্লাস মার্জার (মুছবেন না)
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// ইংরেজি সংখ্যাকে বাংলায় রূপান্তর (যেমন: 850 -> ৮৫০)
const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
export function toBanglaDigits(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\d/g, (d) => bnDigits[Number(d)]);
}

// টাকা ফরম্যাট (যেমন: 1250 -> ৳১,২৫০)
export function formatPrice(amount, language = "bn") {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return language === "en" ? "৳0" : "৳০";
  }
  const formatted = Number(amount).toLocaleString("en-IN");
  return `৳${language === "en" ? formatted : toBanglaDigits(formatted)}`;
}

export function formatDeliveryCharge(amount, language = "bn") {
  const formatted = formatPrice(amount, language);
  if (amount === 0 || amount === "0") {
    return language === "en" ? `Free (${formatted})` : `ফ্রি (${formatted})`;
  }
  return formatted;
}

// ডিসকাউন্ট পার্সেন্টেজ হিসাব
export function getDiscountPercent(basePrice, salePrice) {
  if (!basePrice || !salePrice || salePrice >= basePrice) return 0;
  return Math.round(((basePrice - salePrice) / basePrice) * 100);
}

export function getProductDiscountPercent(product) {
  const variants = product?.variants || [];
  if (variants.length > 0) {
    return Math.max(0, ...variants.map(({ price, salePrice }) => getDiscountPercent(price, salePrice)));
  }
  return getDiscountPercent(product?.basePrice, product?.salePrice);
}

// স্টক স্ট্যাটাস বাংলা ব্যাজ ও কালার
export function getStockBadge(status) {
  const map = {
    IN_STOCK: { label: "স্টক আছে", className: "bg-emerald-100 text-emerald-700" },
    LIMITED: { label: "সীমিত স্টক", className: "bg-amber-100 text-amber-700" },
    PREORDER: { label: "অর্ডার নেওয়া হচ্ছে", className: "bg-blue-100 text-blue-700" },
    OUT_OF_STOCK: { label: "স্টক শেষ", className: "bg-red-100 text-red-700" },
  };
  return map[status] || map.IN_STOCK;
}

// Recent Sales Popup-এর জন্য বাংলা সময় (যেমন: "১২ মিনিট আগে")
export function formatTimeAgoBn(dateString) {
  if (!dateString) return "কিছুক্ষণ আগে";
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(dateString).getTime()) / 1000));

  if (diffSec < 60) return "এইমাত্র";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${toBanglaDigits(diffMin)} মিনিট আগে`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${toBanglaDigits(diffHour)} ঘণ্টা আগে`;
  const diffDay = Math.floor(diffHour / 24);
  return `${toBanglaDigits(diffDay)} দিন আগে`;
}

// Cloudinary ইমেজ f_auto, q_auto ও width অপ্টিমাইজেশন
export function optimizeCloudinaryUrl(url, width = 800) {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url || "/placeholder.png";
  }
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
}
