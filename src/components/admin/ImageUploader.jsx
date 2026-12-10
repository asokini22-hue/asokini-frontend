"use client";

import Image from "next/image";
import { useState } from "react";
import { Loader2, Upload, X, Star } from "lucide-react";
import { toast } from "sonner";
import { optimizeCloudinaryUrl } from "@/lib/utils";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // ৫MB

export default function ImageUploader({
  existingImages = [],
  onExistingChange,
  onUploadImage,
  maxImages = 8,
}) {
  const [uploadingFiles, setUploadingFiles] = useState([]);
  const totalCount = existingImages.length + uploadingFiles.length;

  const handleFileSelect = async (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const validFiles = [];
    const pendingCount = totalCount;
    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`${file.name}: শুধু JPG, PNG বা WebP ছবি আপলোড করা যাবে।`);
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        toast.error(`${file.name}: ছবির সাইজ সর্বোচ্চ ৫MB হতে হবে।`);
        continue;
      }
      if (pendingCount + validFiles.length >= maxImages) {
        toast.error(`সর্বোচ্চ ${maxImages}টি ছবি আপলোড করা যাবে।`);
        break;
      }
      validFiles.push({
        id: `${Date.now()}-${validFiles.length}-${file.name}`,
        file,
        preview: URL.createObjectURL(file),
        isPrimary:
          existingImages.length === 0 &&
          uploadingFiles.length === 0 &&
          validFiles.length === 0,
      });
    }

    e.target.value = "";
    if (validFiles.length === 0) return;

    setUploadingFiles((prev) => [...prev, ...validFiles]);
    let shouldSetPrimary = validFiles[0].isPrimary;
    for (const item of validFiles) {
      try {
        await onUploadImage(item.file, shouldSetPrimary);
        shouldSetPrimary = false;
        toast.success(`${item.file.name}: ছবি Cloudinary-তে আপলোড হয়েছে।`);
      } catch (error) {
        toast.error(error?.message || `${item.file.name}: ছবি আপলোড করতে সমস্যা হয়েছে।`);
      } finally {
        URL.revokeObjectURL(item.preview);
        setUploadingFiles((prev) => prev.filter((file) => file.id !== item.id));
      }
    }
  };

  const setPrimaryExisting = (idx) => {
    onExistingChange(
      existingImages.map((img, i) => ({ ...img, isPrimary: i === idx }))
    );
  };

  const removeExisting = (idx) => {
    onExistingChange(existingImages.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-gray-700">
          প্রোডাক্টের ছবি ({totalCount}/{maxImages}) — সর্বোচ্চ ৫MB (JPG/PNG/WebP)
        </label>
        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold rounded-lg cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5" />
          <span>ছবি বাছাই করুন</span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileSelect}
            disabled={uploadingFiles.length > 0}
            className="hidden"
          />
        </label>
      </div>

      {totalCount === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center text-xs text-gray-400">
          এখনো কোনো ছবি যোগ করা হয়নি। উপরে ছবি বাছাই করুন বাটনে ক্লিক করুন।
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
          {existingImages.map((img, idx) => (
            <div
              key={img.id || img.publicId || img.url || idx}
              className={`relative aspect-square rounded-xl overflow-hidden border-2 bg-gray-100 group ${
                img.isPrimary ? "border-orange-500" : "border-gray-200"
              }`}
            >
              <Image
                src={optimizeCloudinaryUrl(img.url, 300)}
                alt={`ছবি ${idx + 1}`}
                fill
                sizes="120px"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => setPrimaryExisting(idx)}
                title="প্রাইমারি ছবি বানান"
                className={`absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 ${
                  img.isPrimary
                    ? "bg-orange-500 text-white"
                    : "bg-black/60 text-white hover:bg-orange-500"
                }`}
              >
                <Star className="w-2.5 h-2.5 fill-current" />
                <span>{img.isPrimary ? "মেইন" : "সেট"}</span>
              </button>
              <button
                type="button"
                onClick={() => removeExisting(idx)}
                aria-label="মুছুন"
                className="absolute top-1.5 right-1.5 p-1 rounded-full bg-red-600 text-white opacity-90 hover:opacity-100"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}

          {uploadingFiles.map((item) => (
            <div
              key={item.id}
              className="relative aspect-square rounded-xl overflow-hidden border-2 border-blue-300 bg-gray-100"
            >
              <Image
                src={item.preview}
                alt={`${item.file.name} আপলোড হচ্ছে`}
                fill
                sizes="120px"
                className="object-cover opacity-70"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/35 text-white">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span className="text-[10px] font-semibold">আপলোড হচ্ছে...</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}