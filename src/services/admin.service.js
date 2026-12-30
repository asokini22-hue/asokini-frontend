import apiClient, { uncachedGetConfig } from "./apiClient";

export const getMetaStatus = () => apiClient.get("/admin/orders/meta-status", uncachedGetConfig);

const multipartConfig = {
  headers: { "Content-Type": "multipart/form-data" },
};

// অথেনটিকেশন
export const adminLogin = (credentials) => apiClient.post("/auth/login", credentials);
export const adminLogout = () => apiClient.post("/auth/logout");
export const getAdminMe = () => apiClient.get("/auth/me");

// ড্যাশবোর্ড অ্যানালিটিক্স
export const getAdminDashboard = () => apiClient.get("/admin/dashboard", uncachedGetConfig);

// প্রোডাক্ট ম্যানেজমেন্ট (Cloudinary ছবি আপলোডের জন্য FormData সাপোর্টসহ)
export const createAdminProduct = (formData) =>
  apiClient.post("/admin/products", formData, multipartConfig);
export const getAdminProduct = (id) => apiClient.get(`/admin/products/${id}`, uncachedGetConfig);
export const saveProductCampaign = (id, payload) =>
  apiClient.patch(`/admin/products/${encodeURIComponent(id)}/campaign`, payload);
export const updateAdminProduct = (id, formData) =>
  apiClient.patch(`/admin/products/${id}`, formData, multipartConfig);
export const uploadAdminProductImage = (formData) =>
  apiClient.post("/admin/products/upload-image", formData, multipartConfig);
export const reorderAdminProducts = (items) =>
  apiClient.patch("/admin/products/reorder", { items });
export const deleteAdminProduct = (id) =>
  apiClient.delete(`/admin/products/${id}`);

// অর্ডার ম্যানেজমেন্ট ও স্টক ট্রানজেকশন
export const getAdminOrders = (params = {}, signal) =>
  apiClient.get("/admin/orders", { params, signal });
export const createAdminOrder = (payload) => apiClient.post("/admin/orders", payload);
export const editAdminOrder = (id, payload) =>
  apiClient.patch(`/admin/orders/${id}/edit`, payload);
export const confirmAdminOrder = (id) =>
  apiClient.patch(`/admin/orders/${id}/confirm`);
export const updateAdminOrderDeliveryCharge = (id, freeDelivery) =>
  apiClient.patch(`/admin/orders/${id}/delivery-charge`, { freeDelivery });
export const updateAdminOrderStatus = (id, payload) =>
  apiClient.patch(`/admin/orders/${id}/status`, payload);

// ক্যাটাগরি ম্যানেজমেন্ট
export const createAdminCategory = (data) => apiClient.post("/admin/categories", data);
export const updateAdminCategory = (id, data) =>
  apiClient.patch(`/admin/categories/${id}`, data);
export const deleteAdminCategory = (id) =>
  apiClient.delete(`/admin/categories/${id}`);

// ব্যানার ম্যানেজমেন্ট
export const createAdminBanner = (formData) =>
  apiClient.post("/admin/banners", formData, multipartConfig);
export const updateAdminBanner = (id, data) =>
  apiClient.patch(`/admin/banners/${id}`, data);
export const deleteAdminBanner = (id) =>
  apiClient.delete(`/admin/banners/${id}`);

// কাস্টম পেজ (Privacy Policy, Terms)
export const createAdminPage = (data) => apiClient.post("/admin/pages", data);
export const updateAdminPage = (id, data) => apiClient.patch(`/admin/pages/${id}`, data);
export const deleteAdminPage = (id) => apiClient.delete(`/admin/pages/${id}`);

// গ্লোবাল সাইট, পপআপ ও Meta Pixel সেটিংস
export const updateAdminSettings = (data) => apiClient.put("/admin/settings", data);

export const checkSteadfast = () =>
  apiClient.get("/admin/orders/steadfast/check", uncachedGetConfig);
export const bookSteadfast = (id, expectedTotal) =>
  apiClient.post(`/admin/orders/${id}/steadfast`, { expectedTotal });
export const resolveSteadfast = (id, details) =>
  apiClient.post(`/admin/orders/${id}/steadfast/resolve`, details);
