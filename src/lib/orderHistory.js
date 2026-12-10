const STORAGE_KEY = "asokini_order_history";
const MAX_ORDERS = 20;

export function getOrderHistory() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOrderToHistory(order) {
  if (typeof window === "undefined" || !order?.orderNumber) return;

  try {
    const existing = getOrderHistory();
    const newEntry = {
      orderNumber: order.orderNumber,
      phone: order.phone,
      total: Number(order.total) || 0,
      status: order.status || "PENDING",
      createdAt: order.createdAt || new Date().toISOString(),
      itemCount: Array.isArray(order.items)
        ? order.items.reduce((sum, i) => sum + (Number(i.quantity) || 1), 0)
        : 1,
      firstProductName: order.items?.[0]?.productName || "অর্ডার আইটেম",
    };

    // একই অর্ডার নম্বর আগে থাকলে বাদ দিয়ে নতুনটা সবার উপরে রাখা
    const filtered = existing.filter((o) => o.orderNumber !== newEntry.orderNumber);
    const updated = [newEntry, ...filtered].slice(0, MAX_ORDERS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // localStorage ব্লক থাকলে চুপচাপ স্কিপ করবে
  }
}

export function removeOrderFromHistory(orderNumber) {
  if (typeof window === "undefined") return [];
  try {
    const updated = getOrderHistory().filter((o) => o.orderNumber !== orderNumber);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}