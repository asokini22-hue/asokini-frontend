import apiClient from "./apiClient";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

// সার্ভার কম্পোনেন্টের জন্য ক্যাশ-ফ্রি (Live) ফেচ হেল্পার
async function fetchFresh(endpoint, fallback = null) {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, { cache: "no-store" });
    if (!res.ok) return fallback;
    const json = await res.json();
    return json?.data ?? fallback;
  } catch {
    return fallback;
  }
}

// ক্যাটাগরি
export const getCategories = () => apiClient.get("/categories");
export const getCategoryTree = () => apiClient.get("/categories/tree");
export const getCategoriesServer = () => fetchFresh("/categories", []);
export const getCategoryTreeServer = () => fetchFresh("/categories/tree", []);

// ব্যানার
export const getBanners = () => apiClient.get("/banners");
export const getBannersServer = () => fetchFresh("/banners", []);

// গ্লোবাল সেটিংস (লোগো, ফোন, ডেলিভারি চার্জ, পপআপ, Pixel ID)
export const getSettings = () => apiClient.get("/settings");
export const getSettingsServer = () => fetchFresh("/settings", null);

// কাস্টম পেজ (Privacy Policy, Terms, About Us)
export const getPageBySlugServer = (slug) =>
  fetchFresh(`/pages/${encodeURIComponent(slug)}`, null);