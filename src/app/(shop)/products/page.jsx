import { Suspense } from "react";
import CatalogView from "@/components/shop/CatalogView";

export const metadata = {
  title: "সব পণ্য",
  description: "asokini.com-এর সব পণ্য দেখুন, ক্যাটাগরি ও দাম অনুযায়ী ফিল্টার করে ক্যাশ অন ডেলিভারিতে অর্ডার করুন।",
};

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-12 text-center text-sm text-gray-500">
          পণ্য লোড হচ্ছে...
        </div>
      }
    >
      <CatalogView title="সব পণ্য" />
    </Suspense>
  );
}