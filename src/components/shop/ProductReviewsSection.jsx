"use client";

import { useEffect, useState, useCallback } from "react";
import { Star, Loader2, Send, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import {
  getProductReviews,
  createProductReview,
} from "@/services/review.service";
import { toBanglaDigits } from "@/lib/utils";
import { getSectionStyleProps } from "@/lib/sectionThemes";
import { useLanguage } from "@/components/shared/LanguageProvider";

// যেকোনো API রেসপন্স স্ট্রাকচার (res.data.data / res.data / res) থেকে অ্যারে বের করা
function extractReviewsList(res) {
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res)) return res;
  return [];
}

export default function ProductReviewsSection({ id, productId, themeContent = {} }) {
  const { t, language } = useLanguage();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const fetchReviews = useCallback(async () => {
    if (!productId) return;
    try {
      const res = await getProductReviews(productId);
      setReviews(extractReviewsList(res));
    } catch (err) {
      console.error("Review fetch error:", err);
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName.trim() || !comment.trim()) {
      toast.error(t("আপনার নাম ও মতামত লিখুন।", "Enter your name and review."));
      return;
    }

    setSubmitting(true);
    try {
      const res = await createProductReview({
        productId,
        customerName: customerName.trim(),
        rating,
        comment: comment.trim(),
      });

      const created = res?.data?.data || res?.data || null;
      if (created && created.id) {
        setReviews((prev) => [created, ...prev]);
      } else {
        await fetchReviews();
      }

      toast.success(t("ধন্যবাদ! আপনার রিভিউটি সফলভাবে জমা হয়েছে।", "Thank you! Your review has been submitted."));
      setCustomerName("");
      setComment("");
      setRating(5);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          t("রিভিউ জমা দিতে সমস্যা হয়েছে।", "Could not submit your review.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + Number(r.rating || 5), 0) /
          reviews.length
        ).toFixed(1)
      : "0.0";
  const theme = getSectionStyleProps(themeContent);

  return (
    <section
        id={id}
        className={`scroll-mt-24 rounded-2xl border border-current/10 p-5 sm:p-8 shadow-xs space-y-6 ${theme.className}`}
        style={theme.style}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-orange-600" />
          <h2 className="text-lg sm:text-xl font-bold">
            {themeContent.title || t("কাস্টমার রিভিউ", "Customer reviews")} (
            {language === "en" ? reviews.length : toBanglaDigits(reviews.length)})
          </h2>
        </div>
        {reviews.length > 0 && (
          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span className="text-sm font-bold text-amber-700">
              {language === "en" ? avgRating : toBanglaDigits(avgRating)} / {language === "en" ? "5" : "৫"}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* বাম পাশে রিভিউ লিস্ট */}
        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <div className="py-8 flex justify-center text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : reviews.length > 0 ? (
            reviews.map((rev, idx) => (
              <div
                key={rev.id || idx}
                className="p-4 rounded-xl bg-gray-50/80 border border-gray-100 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm text-gray-900">
                    {rev.customerName || t("সম্মানিত ক্রেতা", "Customer")}
                  </p>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: Number(rev.rating || 5) }).map(
                      (_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      )
                    )}
                  </div>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {rev.comment}
                </p>
              </div>
            ))
          ) : (
            <div className="py-10 text-center text-sm text-gray-500 bg-gray-50 rounded-xl border border-gray-100">
              {t("এই পণ্যে এখনো কোনো রিভিউ নেই। প্রথম রিভিউটি আপনিই দিন!", "No reviews for this product yet. Be the first to review!")}
            </div>
          )}
        </div>

        {/* ডান পাশে রিভিউ ফর্ম */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-4 sm:p-5 rounded-xl bg-orange-50/40 border border-orange-100 space-y-3.5 h-fit"
        >
          <h3 className="font-bold text-gray-900 text-sm sm:text-base">
            {t("আপনার মতামত লিখুন", "Write a review")}
          </h3>

          {/* স্টার রেটিং সিলেক্টর */}
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-0.5 focus:outline-none"
                aria-label={`${star} ${t("স্টার", "stars")}`}
              >
                <Star
                  className={`w-6 h-6 transition-colors ${
                    star <= rating
                      ? "text-amber-400 fill-amber-400"
                      : "text-gray-300"
                  }`}
                />
              </button>
            ))}
          </div>

          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder={t("আপনার নাম *", "Your name *")}
            className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:border-orange-500"
          />

          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t("পণ্যটি কেমন লেগেছে লিখুন... *", "How did you like the product? *")}
            className="w-full p-3 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:border-orange-500 resize-none"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>{t("রিভিউ জমা দিন", "Submit review")}</span>
          </button>
        </form>
      </div>
    </section>
  );
}
