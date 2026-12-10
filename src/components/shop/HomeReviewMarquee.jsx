"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Star, Quote, CheckCircle2 } from "lucide-react";
import { getHomepageReviews } from "@/services/review.service";

const DEMO_REVIEWS = [
  {
    id: "demo-1",
    customerName: "ডেমো ক্রেতা ১",
    rating: 5,
    comment: "এটি শুধু ডিজাইন দেখানোর নমুনা; আসল ক্রেতার রিভিউ নয়।",
    isDemo: true,
  },
  {
    id: "demo-2",
    customerName: "ডেমো ক্রেতা ২",
    rating: 4,
    comment: "এই কার্ডটি চলমান রিভিউ স্লাইডারের preview content।",
    isDemo: true,
  },
  {
    id: "demo-3",
    customerName: "ডেমো ক্রেতা ৩",
    rating: 5,
    comment: "বাস্তব রিভিউ যোগ হলে এই নমুনার বদলে সেটি দেখানো হবে।",
    isDemo: true,
  },
  {
    id: "demo-4",
    customerName: "ডেমো ক্রেতা ৪",
    rating: 4,
    comment: "লোকাল development preview-এর জন্য এই নমুনা ব্যবহার হচ্ছে।",
    isDemo: true,
  },
  {
    id: "demo-5",
    customerName: "ডেমো ক্রেতা ৫",
    rating: 5,
    comment: "এটি কোনো বাস্তব ক্রেতার অভিজ্ঞতা বা endorsement নয়।",
    isDemo: true,
  },
];

function extractList(res) {
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  return [];
}

function ReviewCard({ review }) {
  return (
    <div className="w-72 sm:w-80 shrink-0 bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-0.5 text-amber-400">
            {Array.from({ length: Number(review.rating || 5) }).map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-current" />
            ))}
          </div>
          <Quote className="w-5 h-5 text-orange-200" />
        </div>

        <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">
          “{review.comment}”
        </p>
      </div>

      <div className="pt-3 border-t border-gray-100 space-y-1.5">
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-sm text-gray-900">
            {review.customerName || "সম্মানিত ক্রেতা"}
          </span>
          {review.isDemo ? (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
              ডেমো
            </span>
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          )}
        </div>

        {review.product?.slug && (
          <Link
            href={`/products/${review.product.slug}`}
            className="block text-xs text-orange-600 hover:underline line-clamp-1 font-medium"
          >
            পণ্য: {review.product.name}
          </Link>
        )}
      </div>
    </div>
  );
}

export default function HomeReviewMarquee({ products = [] }) {
  const [reviews, setReviews] = useState([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let active = true;
    getHomepageReviews(products)
      .then((res) => {
        if (active) {
          setReviews(extractList(res));
          setLoadError(false);
        }
      })
      .catch(() => {
        if (active) {
          setReviews([]);
          setLoadError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [products]);

  const demoReviews =
    process.env.NODE_ENV !== "production"
      ? DEMO_REVIEWS.slice(0, Math.max(0, 5 - reviews.length))
      : [];
  const hasDemoReviews = demoReviews.length > 0;
  const visibleReviews = [...reviews, ...demoReviews];
  const useMarquee = visibleReviews.length >= 3;
  const trackItems = useMarquee
    ? [...visibleReviews, ...visibleReviews]
    : visibleReviews;

  return (
    <section className="py-8 sm:py-10 bg-gradient-to-b from-gray-50/80 to-white border-y border-gray-100 overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 mb-6 text-center space-y-1">
        <span className="inline-block text-xs font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-3 py-1 rounded-full">
          {hasDemoReviews ? "ডেমোসহ রিভিউ প্রিভিউ" : "ক্রেতাদের অভিজ্ঞতা"}
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900">
          {hasDemoReviews
            ? "রিভিউ স্লাইডার প্রিভিউ"
            : "আমাদের সম্মানিত গ্রাহকদের মতামত"}
        </h2>
        <p className="text-xs sm:text-sm text-gray-500">
          {hasDemoReviews
            ? reviews.length > 0
              ? "ডেমো কার্ডগুলো শুধু preview; আসল রিভিউ আলাদা করে চিহ্নিত।"
              : "এগুলো শুধু development preview-এর নমুনা, আসল customer review নয়।"
            : "সারা বাংলাদেশের গ্রাহকদের বাস্তব রিভিউ"}
        </p>
      </div>

      {loadError && !hasDemoReviews ? (
        <p className="mx-auto max-w-7xl px-3 text-center text-sm text-red-600 sm:px-6">
          রিভিউ লোড করা যায়নি। কিছুক্ষণ পরে আবার চেষ্টা করুন।
        </p>
      ) : visibleReviews.length === 0 ? (
        <div className="mx-auto max-w-7xl px-3 text-center text-sm text-gray-500 sm:px-6">
          এখনো কোনো অনুমোদিত রিভিউ নেই। পণ্যের পেজে গিয়ে আপনার অভিজ্ঞতা শেয়ার
          করুন।
        </div>
      ) : useMarquee ? (
        <div className="relative w-full overflow-hidden">
          <div className="asokini-marquee-track flex-row flex-nowrap gap-4 px-2">
            {trackItems.map((rev, idx) => (
              <ReviewCard key={`${rev.id}-${idx}`} review={rev} />
            ))}
          </div>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 flex flex-wrap justify-center gap-4">
          {visibleReviews.map((rev) => (
            <ReviewCard key={rev.id} review={rev} />
          ))}
        </div>
      )}
    </section>
  );
}