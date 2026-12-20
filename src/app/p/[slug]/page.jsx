import { notFound } from "next/navigation";
import ProductUnavailable from "@/components/shop/ProductUnavailable";
import ProductDetailClient from "@/components/shop/ProductDetailClient";
import MetaPixel from "@/components/shared/MetaPixel";
import FloatingChatButtons from "@/components/shared/FloatingChatButtons";
import { getProductBySlugServer } from "@/services/product.service";
import { getSettingsServer } from "@/services/category.service";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { status, product } = await getProductBySlugServer(slug);
  if (status === "unavailable") return { title: "সাময়িক সমস্যা" };

  if (!product) {
    return { title: "অফার পাওয়া যায়নি" };
  }

  const primaryImage =
    product.images?.find((i) => i.isPrimary)?.url || product.images?.[0]?.url;

  return {
    title: product.seoTitle || product.name,
    description: product.seoDesc || product.shortDesc || product.name,
    openGraph: {
      title: product.seoTitle || product.name,
      images: primaryImage ? [{ url: primaryImage }] : [],
    },
  };
}

export default async function FocusedLandingPage({ params }) {
  const { slug } = await params;
  const [{ status, product }, settings] = await Promise.all([
    getProductBySlugServer(slug),
    getSettingsServer(),
  ]);

  if (status === "unavailable") return <ProductUnavailable />;
  if (status === "missing") {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <ProductDetailClient product={product} settings={settings} focusedMode />
      <FloatingChatButtons settings={settings} />
      <MetaPixel settings={settings} />
    </div>
  );
}
