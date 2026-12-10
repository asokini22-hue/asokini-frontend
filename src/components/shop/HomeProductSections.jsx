"use client";

import Link from "next/link";
import { ArrowRight, Flame, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { HOME_PRODUCT_SECTIONS } from "@/lib/homeProductSections";
import FlashSaleSection from "./FlashSaleSection";
import ProductCard from "./ProductCard";

const sectionIcons = {
  hotProducts: Flame,
  todaysPicks: Sparkles,
};

export default function HomeProductSections({ productsBySection, flashSaleEndsAt }) {
  const { t } = useLanguage();

  return HOME_PRODUCT_SECTIONS.map(({ key, tag, label, labelEn }) => {
    const products = productsBySection[key];
    if (products.length === 0) return null;

    if (key === "flashSale") {
      return <FlashSaleSection key={key} products={products} tag={tag} endsAt={flashSaleEndsAt} />;
    }

    const Icon = sectionIcons[key];

    return (
      <section
        key={key}
        aria-labelledby={`home-heading-${key}`}
        className="mx-auto max-w-7xl px-3 sm:px-6"
      >
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-orange-100 pb-2.5 sm:mb-4">
          <h2 id={`home-heading-${key}`} className="flex items-center gap-2 text-lg font-bold text-gray-900 sm:text-xl">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-orange-100 text-orange-700">
              <Icon aria-hidden="true" className="size-4" />
            </span>
            {t(label, labelEn)}
          </h2>
          <Link
            href={`/products?tag=${encodeURIComponent(tag)}`}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-orange-700 hover:underline sm:text-sm"
          >
            {t("সব দেখুন", "View all")}
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    );
  });
}
