export default function robots() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://asokini.com";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/api/", "/checkout", "/order-success"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}