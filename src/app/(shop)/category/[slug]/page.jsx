import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/shop/ProductCard";
import { getCategoryTreeServer } from "@/services/category.service";
import { getProductsServer } from "@/services/product.service";

export const dynamic = "force-dynamic";

// ক্যাটাগরি ট্রি থেকে slug মিলিয়ে ক্যাটাগরি খুঁজে বের করা (সাব-ক্যাটাগরিসহ)
function findCategoryBySlug(categories, slug) {
  for (const cat of categories) {
    if (cat.slug === slug) return cat;
    if (Array.isArray(cat.children) && cat.children.length > 0) {
      const found = findCategoryBySlug(cat.children, slug);
      if (found) return found;
    }
  }
  return null;
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;

  const [categoriesData, productsData] = await Promise.all([
    getCategoryTreeServer(),
    getProductsServer(`category=${encodeURIComponent(slug)}&limit=40`),
  ]);

  const categories = Array.isArray(categoriesData) ? categoriesData : [];
  const category = findCategoryBySlug(categories, slug);

  if (!category) {
    notFound();
  }

  const products = Array.isArray(productsData) ? productsData : [];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* ব্রেডক্রাম্ব ও হেডার */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
        <div>
          <nav className="text-xs text-gray-500 mb-1 flex items-center gap-1.5">
            <Link href="/" className="hover:text-orange-600">
              হোম
            </Link>
            <span>/</span>
            <Link href="/products" className="hover:text-orange-600">
              সব পণ্য
            </Link>
            <span>/</span>
            <span className="text-gray-800 font-medium">{category.name}</span>
          </nav>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {category.name}
          </h1>
        </div>

        <Link
          href="/products"
          className="text-xs sm:text-sm font-semibold text-orange-600 hover:underline"
        >
          ← সব পণ্য দেখুন
        </Link>
      </div>

      {/* প্রোডাক্ট গ্রিড (ডেস্কটপে ৫টি, মোবাইলে ২টি) */}
      {products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="py-16 text-center bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
          <p className="text-gray-600 text-sm">
            এই ক্যাটাগরিতে এখনো কোনো পণ্য যুক্ত করা হয়নি।
          </p>
          <Link
            href="/products"
            className="inline-block px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            অন্যান্য পণ্য দেখুন
          </Link>
        </div>
      )}
    </div>
  );
}