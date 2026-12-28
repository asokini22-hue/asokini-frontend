import { notFound } from "next/navigation";
import ProductUnavailable from "@/components/shop/ProductUnavailable";
import ProductDetailClient from "@/components/shop/ProductDetailClient";
import { getProductBySlugServer } from "@/services/product.service";
import { getSettingsServer } from "@/services/category.service";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { status, product } = await getProductBySlugServer(slug);
  if (status === "unavailable") return { title: "সাময়িক সমস্যা" };

  if (!product) {
    return { title: "পণ্য পাওয়া যায়নি" };
  }

  const primaryImage =
    product.images?.find((i) => i.isPrimary)?.url || product.images?.[0]?.url;

  return {
    title: product.seoTitle || product.name,
    description:
      product.seoDesc ||
      product.shortDesc ||
      `${product.name} এখন ক্যাশ অন ডেলিভারিতে অর্ডার করুন asokini.com থেকে।`,
    openGraph: {
      title: product.seoTitle || product.name,
      description: product.seoDesc || product.shortDesc || "",
      images: primaryImage ? [{ url: primaryImage }] : [],
    },
  };
}

export default async function ProductDetailPage({ params, searchParams }) {
  const { variant } = await searchParams;
  const { slug } = await params;
  const [{ status, product }, settings] = await Promise.all([
    getProductBySlugServer(slug),
    getSettingsServer(),
  ]);

  if (status === "unavailable") return <ProductUnavailable />;
  if (status === "missing") {
    notFound();
  }

  const effectivePrice = product.salePrice ?? product.basePrice;
  const primaryImage =
    product.images?.find((i) => i.isPrimary)?.url || product.images?.[0]?.url;

  // গুগল SEO-র জন্য Product JSON-LD স্কিমা
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: primaryImage ? [primaryImage] : [],
    description: product.shortDesc || product.name,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price: effectivePrice,
      availability:
        product.stockStatus === "OUT_OF_STOCK"
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient key={product.id + (variant || "")} initialVariantId={variant} product={product} settings={settings} />
    </>
  );
}
