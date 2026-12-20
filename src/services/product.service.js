import { cache } from "react";
import apiClient, { API_BASE_URL, serverFetch, uncachedGetConfig } from "./apiClient";
import { fetchProduct } from "./fetchProduct.mjs";

// ক্লায়েন্ট-সাইড প্রোডাক্ট লিস্ট (ফিল্টার, সার্চ, সর্ট, ইনফিনিট লোড)
export async function getProducts(params = {}) {
  // খালি প্যারামিটার বাদ দিয়ে ক্লিন কুয়েরি পাঠানো
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([_, v]) => v !== "" && v !== null && v !== undefined)
  );
  return apiClient.get("/products", { ...uncachedGetConfig, params: cleanParams });
}

// Product prices and stock are read fresh for each server request.
export async function getProductsServer(queryString = "") {
  return serverFetch(`/products${queryString ? `?${queryString}` : ""}`, { revalidate: 0 });
}

// সিঙ্গেল প্রোডাক্ট + ভ্যারিয়েন্ট + approved রিভিউ + ল্যান্ডিং সেকশন (সার্ভার/SEO)
// Share one lookup between metadata and page rendering for this request only.
export const getProductBySlugServer = cache((slug) =>
  fetchProduct(`${API_BASE_URL}/products/${slug}`)
);

// সিঙ্গেল প্রোডাক্ট (ক্লায়েন্ট)
export async function getProductBySlug(slug) {
  return apiClient.get(`/products/${slug}`, uncachedGetConfig);
}
