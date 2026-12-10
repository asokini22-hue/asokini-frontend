"use client";

import Image from "next/image";
import { Star } from "lucide-react";
import { optimizeCloudinaryUrl, toBanglaDigits } from "@/lib/utils";

export default function ReviewBlock({ reviews = [] }) {
  const approvedReviews = reviews.filter((r) => r.isApproved !== false);

  if (approvedReviews.length === 0) return null;

  return (
    <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-8 shadow-xs">
      <div className="text-center mb-6">
        <h3 className="text-xl sm:text-2xl font-bold text-gray-900">
          সম্মানিত ক্রেতাদের রিভিউ ({toBanglaDigits(approvedReviews.length)})
        </h3>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          আমাদের পণ্য ব্যবহার করে ক্রেতাদের বাস্তব অভিজ্ঞতা
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {approvedReviews.map((review) => (
          <div
            key={review.id}
            className="p-4 rounded-xl border border-gray-200 bg-gray-50/60 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="font-bold text-gray-900 text-sm">
                  {review.customerName}
                </p>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < (review.rating || 5)
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                {review.comment}
              </p>
            </div>

            {review.imageUrl && (
              <div className="relative w-full h-36 rounded-lg overflow-hidden border border-gray-200 bg-white">
                <Image
                  src={optimizeCloudinaryUrl(review.imageUrl, 400)}
                  alt={`${review.customerName}-এর রিভিউ ছবি`}
                  fill
                  sizes="(max-width: 768px) 100vw, 300px"
                  className="object-cover"
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}