import HeroSlider from "@/components/shop/HeroSlider";
import HomeProductSections from "@/components/shop/HomeProductSections";
import HomeQuickTabs from "@/components/shop/HomeQuickTabs";
import HomeReviewMarquee from "@/components/shop/HomeReviewMarquee";
import { HOME_PRODUCT_SECTIONS } from "@/lib/homeProductSections";
import { getProductDiscountPercent } from "@/lib/utils";
import {
  getBannersServer,
  getCategoryTreeServer,
} from "@/services/category.service";
import { getProductsServer } from "@/services/product.service";

export const dynamic = "force-dynamic";

const sectionLimits = { flashSale: 8, hotProducts: 5, todaysPicks: 4 };

export default async function HomePage() {
  const [bannersData, categoriesData, productsData, sectionResults] = await Promise.all([
    getBannersServer(),
    getCategoryTreeServer(),
    getProductsServer("sort=serial&limit=50"),
    Promise.all(
      HOME_PRODUCT_SECTIONS.map(async ({ key, tag }) => {
        const limit = sectionLimits[key];
        const items = await getProductsServer(
          `tag=${encodeURIComponent(tag)}&sort=serial&limit=${limit}`,
          { revalidate: 0 }
        );
        return [key, Array.isArray(items) ? items : []];
      })
    ),
  ]);

  const banners = Array.isArray(bannersData) ? bannersData : [];
  const categories = Array.isArray(categoriesData) ? categoriesData : [];
  const products = Array.isArray(productsData) ? productsData : [];

  const productsBySection = Object.fromEntries(sectionResults);
  const catalogDeals = products.filter((product) => getProductDiscountPercent(product) > 0);
  const heroOffers = productsBySection.hotProducts.length ? productsBySection.hotProducts
    : catalogDeals.length ? catalogDeals : products.slice(0, 5);
  const flashSaleEndsAt = Date.parse(process.env.FLASH_SALE_END_AT ?? "");

  return (
    <div className="space-y-5 sm:space-y-10 pb-6">
      <HeroSlider banners={banners} discountProducts={heroOffers} />

      {/* ২. ক্যাটাগরি + কুইক ট্যাব প্রোডাক্ট গ্রিড */}
      {products.length > 0 ? (
        <HomeQuickTabs products={products} categories={categories} />
      ) : (
        <section className="max-w-7xl mx-auto px-3 sm:px-6 py-12 text-center text-gray-500 text-sm">
          এখনো কোনো পণ্য যুক্ত করা হয়নি। অ্যাডমিন প্যানেল থেকে নতুন পণ্য যোগ করুন।
        </section>
      )}

      <HomeProductSections
        productsBySection={productsBySection}
        flashSaleEndsAt={Number.isFinite(flashSaleEndsAt) ? flashSaleEndsAt : null}
      />

      {/* ৪. ফুটারের ঠিক আগে কাস্টমার রিভিউ মারকুই */}
      <HomeReviewMarquee products={products} />
    </div>
  );
}
