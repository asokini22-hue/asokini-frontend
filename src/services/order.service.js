import apiClient from "./apiClient";

// নতুন গেস্ট COD অর্ডার তৈরি
export async function createCodOrder(payload) {
  return apiClient.post("/orders", payload);
}

// Recent Sales Notification Popup-এর সর্বশেষ ১৫টি অর্ডার
export async function getLiveRecentOrders() {
  return apiClient.get("/orders/live-recent");
}

// অর্ডার নম্বর ও ফোন নম্বর দিয়ে নিরাপদ ট্র্যাকিং
export async function trackOrder({ orderNumber, phone }) {
  return apiClient.post("/orders/track", { orderNumber, phone }, { withCredentials: false });
}
