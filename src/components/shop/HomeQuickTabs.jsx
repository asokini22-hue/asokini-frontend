"use client";

import { useState } from "react";
import Link from "next/link";
import ProductCard from "./ProductCard";
import CategoryAutoSlider from "@/components/shared/CategoryAutoSlider";
import { useLanguage } from "@/components/shared/LanguageProvider";

export default function HomeQuickTabs({ products = [], categories = [] }) {
  const [selectedCategorySlug, setSelectedCategorySlug] = useState("");
  const { t } = useLanguage();

  // ক্যাটাগরি ও তার সাব-ক্যাটাগরির সব প্রোডাক্ট বের করার হেল্পার
  const getCategoryProducts = (cat) => {
    const validIds = new Set([
      cat.id,
      ...(Array.isArray(cat.children) ? cat.children.map((c) => c.id) : []),
    ]);
    return products.filter((p) => validIds.has(p.categoryId));
  };

  const getCategoryImage = (cat) => {
    if (cat.imageUrl || cat.image) return cat.imageUrl || cat.image;

    const firstProduct = getCategoryProducts(cat)[0];
    return (
      firstProduct?.images?.find((img) => img.isPrimary)?.url ||
      firstProduct?.images?.[0]?.url ||
      null
    );
  };

  const sliderItems = categories.map((category) => ({
    ...category,
    imageUrl: getCategoryImage(category),
  }));

  const filteredProducts =
    !selectedCategorySlug
      ? products
      : (() => {
          const activeCat = categories.find((c) => c.slug === selectedCategorySlug);
          return activeCat ? getCategoryProducts(activeCat) : [];
        })();

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg sm:text-xl font-bold text-gray-900">
          {t("ক্যাটাগরি", "Categories")}
        </h2>
        <Link
          href="/products"
          className="text-xs sm:text-sm font-semibold text-orange-600 hover:underline"
        >
          {t("সব দেখুন", "View all")} →
        </Link>
      </div>

      <CategoryAutoSlider
        items={sliderItems}
        activeSlug={selectedCategorySlug}
        onSelect={(category) => setSelectedCategorySlug(category.slug)}
        onSelectAll={() => setSelectedCategorySlug("")}
      />

      {/* সিলেক্ট করা ক্যাটাগরির প্রোডাক্ট গ্রিড */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {filteredProducts.slice(0, 10).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="py-10 text-center text-sm text-gray-500 bg-gray-50 rounded-2xl border border-gray-100">
          {t("এই ক্যাটাগরিতে এখনো কোনো পণ্য যুক্ত করা হয়নি।", "No products have been added to this category yet.")}
        </div>
      )}
    </section>
  );
}