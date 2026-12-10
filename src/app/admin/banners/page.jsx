"use client";

import { useState } from "react";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Upload, Trash2, Loader2, ExternalLink } from "lucide-react";
import { getBanners } from "@/services/category.service";
import {
  createAdminBanner,
  updateAdminBanner,
  deleteAdminBanner,
} from "@/services/admin.service";
import { optimizeCloudinaryUrl, toBanglaDigits } from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";

export default function AdminBannersPage() {
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [title, setTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-banners"],
    queryFn: getBanners,
  });

  const banners = Array.isArray(data?.data) ? data.data : [];

  const uploadMutation = useMutation({
    mutationFn: (formData) => createAdminBanner(formData),
    onSuccess: () => {
      toast.success(t("নতুন ব্যানার আপলোড হয়েছে!", "Banner uploaded!"));
      setFile(null);
      setPreview("");
      setTitle("");
      setLinkUrl("");
      setSortOrder(0);
      queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
    },
    onError: (err) => toast.error(err?.message || t("ব্যানার আপলোড করতে সমস্যা হয়েছে।", "Could not upload banner.")),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) => updateAdminBanner(id, { isActive }),
    onSuccess: () => {
      toast.success(t("ব্যানার স্ট্যাটাস আপডেট হয়েছে।", "Banner status updated."));
      queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminBanner(id),
    onSuccess: () => {
      toast.success(t("ব্যানার ডিলিট করা হয়েছে।", "Banner deleted."));
      queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
    },
    onError: (err) => toast.error(err?.message || t("ডিলিট করতে সমস্যা হয়েছে।", "Could not delete banner.")),
  });

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (selected.size > 5 * 1024 * 1024) {
      toast.error(t("ছবির সাইজ সর্বোচ্চ ৫MB হতে হবে।", "Image size must be 5 MB or less."));
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) {
      toast.error(t("ব্যানারের ছবি নির্বাচন করুন।", "Select a banner image."));
      return;
    }
    const formData = new FormData();
    formData.append("image", file);
    if (title.trim()) formData.append("title", title.trim());
    if (linkUrl.trim()) formData.append("linkUrl", linkUrl.trim());
    formData.append("sortOrder", String(Number(sortOrder) || 0));
    formData.append("isActive", "true");
    uploadMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          {t("হোমপেজ ব্যানার ম্যানেজমেন্ট", "Homepage banner management")}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
          {t("রেকমেন্ডেড সাইজ:", "Recommended size:")} 1600×600 px (JPG/PNG/WebP, {t("সর্বোচ্চ", "max")} 5 MB)
        </p>
      </div>

      {/* ব্যানার আপলোড ফর্ম */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("ব্যানারের ছবি", "Banner image")} *
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-orange-50 file:text-orange-700 file:font-semibold hover:file:bg-orange-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("শিরোনাম (ঐচ্ছিক)", "Title (optional)")}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("ঈদ স্পেশাল অফার", "Eid special offer")}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {t("ক্লিক লিংক (ঐচ্ছিক)", "Click-through link (optional)")}
              </label>
              <input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="/products?onSale=true"
                className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {t("সিরিয়াল", "Order")}
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>
        </div>

        {preview && (
          <div className="relative w-full max-w-md aspect-[21/8] rounded-xl overflow-hidden border border-gray-200">
            <Image src={preview} alt={t("প্রিভিউ", "Preview")} fill className="object-cover" />
          </div>
        )}

        <button
          type="submit"
          disabled={uploadMutation.isPending}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white text-sm font-bold rounded-xl transition-colors"
        >
          {uploadMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>{t("ব্যানার আপলোড করুন", "Upload banner")}</span>
        </button>
      </form>

      {/* আপলোডকৃত ব্যানার তালিকা */}
      {isLoading ? (
        <div className="text-center py-8 text-sm text-gray-400">{t("লোড হচ্ছে...", "Loading...")}</div>
      ) : banners.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-sm text-gray-500">
          {t("এখনো কোনো ব্যানার যোগ করা হয়নি।", "No banners have been added yet.")}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {banners.map((banner) => (
            <div
              key={banner.id}
              className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs"
            >
              <div className="relative w-full aspect-[21/8] bg-gray-100">
                <Image
                  src={optimizeCloudinaryUrl(banner.imageUrl, 800)}
                  alt={banner.title || t("ব্যানার", "Banner")}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 text-sm truncate">
                    {banner.title || t("শিরোনামহীন ব্যানার", "Untitled banner")}
                  </p>
                  <p className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                    <span>{t("সিরিয়াল:", "Order:")} {language === "en" ? banner.sortOrder ?? 0 : toBanglaDigits(banner.sortOrder ?? 0)}</span>
                    {banner.linkUrl && (
                      <span className="inline-flex items-center gap-0.5 text-orange-600 truncate">
                        <ExternalLink className="w-3 h-3" /> {banner.linkUrl}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      toggleMutation.mutate({
                        id: banner.id,
                        isActive: !banner.isActive,
                      })
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                      banner.isActive
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {banner.isActive ? t("অ্যাক্টিভ", "Active") : t("বন্ধ", "Inactive")}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t("ব্যানারটি ডিলিট করতে চান?", "Delete this banner?"))) {
                        deleteMutation.mutate(banner.id);
                      }
                    }}
                    className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}