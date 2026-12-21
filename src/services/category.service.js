import apiClient, { serverFetch, uncachedGetConfig } from "./apiClient";

// সার্ভার কম্পোনেন্টের জন্য ক্যাশ-ফ্রি (Live) ফেচ হেল্পার
async function fetchFresh(endpoint, fallback = null) {
  const data = await serverFetch(endpoint, { revalidate: 0 });
  return data ?? fallback;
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
export const getSettings = () => apiClient.get("/settings", uncachedGetConfig);
export const getSettingsServer = () => fetchFresh("/settings", null);

// কাস্টম পেজ (Privacy Policy, Terms, About Us)
export const getPageBySlugServer = (slug) =>
  fetchFresh(`/pages/${encodeURIComponent(slug)}`, null);
