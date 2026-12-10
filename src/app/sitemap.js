import { getProductsServer } from "@/services/product.service";
import { getCategoriesServer } from "@/services/category.service";

export default async function sitemap() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://asokini.com";

  const staticRoutes = [
    "",
    "/products",
    "/track-order",
    "/privacy-policy",
    "/terms",
    "/return-policy",
  ].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: route === "" ? 1 : 0.7,
  }));

  const [productsData, categoriesData] = await Promise.all([
    getProductsServer("limit=500"),
    getCategoriesServer(),
  ]);

  const productRoutes = (Array.isArray(productsData) ? productsData : []).map(
    (product) => ({
      url: `${siteUrl}/products/${product.slug}`,
      lastModified: product.updatedAt ? new Date(product.updatedAt) : new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    })
  );

  const categoryRoutes = (Array.isArray(categoriesData) ? categoriesData : []).map(
    (cat) => ({
      url: `${siteUrl}/category/${cat.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    })
  );

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}