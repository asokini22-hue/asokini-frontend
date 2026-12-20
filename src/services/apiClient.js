import axios from "axios";

export const API_BASE_URL = "https://api.asokini.com/api";

export const uncachedGetConfig = {
  adapter: "fetch",
  fetchOptions: { cache: "no-store" },
};
// ১. ক্লায়েন্ট-সাইড Axios ইনস্ট্যান্স (কুকি ও মিউটেশনের জন্য)
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message || "কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন।";
    const errors = error.response?.data?.errors || [];
    return Promise.reject({
      status: error.response?.status,
      message,
      errors,
    });
  }
);

// ২. সার্ভার-সাইড Fetch (Next.js Cache Tags + revalidateTag সাপোর্টসহ)
export async function serverFetch(endpoint, { tags = [], revalidate = 3600 } = {}) {
  try {
    const cacheOptions = revalidate === 0
      ? { cache: "no-store" }
      : { next: { tags, revalidate } };
    const res = await fetch(`${API_BASE_URL}${endpoint}`, cacheOptions);
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch (error) {
    console.error(`serverFetch failed for ${endpoint}:`, error.message);
    return null;
  }
}

export default apiClient;
