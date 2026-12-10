"use client";

import { useState } from "react";
import {
  Sparkles,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Eye,
  EyeOff,
  Upload,
  Loader2,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";

const createId = (prefix = "sec") =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// আপনার চাওয়া হুবহু সিরিয়ালে বাটন তালিকা
const SECTION_BUTTONS = [
  { key: "trust_bar", label: "Trust Bar" },
  { key: "hero", label: "Hero ব্যানার" },
  { key: "gallery_product", label: "Gallery (ছবি)" },
  { key: "compare", label: "তুলনা (Compare)" },
  { key: "offer", label: "স্পেশাল অফার (Offer)" },
  { key: "features_list", label: "বৈশিষ্ট্য (List)" },
  { key: "features_grid", label: "বৈশিষ্ট্য (Grid)" },
  { key: "steps", label: "ধাপসমূহ (Steps)" },
  { key: "gallery_use_cases", label: "Gallery (Use-cases)" },
  { key: "reviews", label: "কাস্টমার রিভিউ (Auto)" },
  { key: "video", label: "YouTube ভিডিও" },
  { key: "faq", label: "প্রশ্ন-উত্তর (FAQ)" },
  { key: "order_form", label: "অর্ডার ফর্ম (Order Form)" },
  { key: "cta_button", label: "CTA বাটন" },
];

const SECTION_TITLES = {
  trust_bar: "TRUST BAR",
  hero: "HERO ব্যানার",
  gallery: "GALLERY",
  compare: "তুলনা (COMPARE)",
  offer: "স্পেশাল অফার (OFFER)",
  features: "বৈশিষ্ট্য (FEATURES)",
  steps: "ব্যবহারের ধাপ (STEPS)",
  reviews: "কাস্টমার রিভিউ (AUTO)",
  video: "YOUTUBE ভিডিও",
  faq: "প্রশ্ন-উত্তর (FAQ)",
  order_form: "অর্ডার ফর্ম (ORDER FORM)",
  cta_button: "CTA বাটন",
};

// প্রতিটা সেকশনের ডিফল্ট ডেটা জেনারেটর
function createSectionByKey(key, productName = "") {
  switch (key) {
    case "trust_bar":
      return {
        id: createId("trust"),
        type: "trust_bar",
        visible: true,
        data: {
          items: [
            { icon: "truck", text: "সারা দেশে দ্রুত হোম ডেলিভারি" },
            { icon: "banknote", text: "১০০% ক্যাশ অন ডেলিভারি" },
            { icon: "shield", text: "পণ্য হাতে পেয়ে যাচাই করে পেমেন্ট" },
            { icon: "refresh", text: "সহজ রিটার্ন সুবিধা" },
          ],
        },
      };

    case "hero":
      return {
        id: createId("hero"),
        type: "hero",
        visible: true,
        data: {
          title: productName || "",
          subtitle: "",
          buttonText: "এখনই অর্ডার করুন",
          images: [], // ৩-৪টি Cloudinary ইমেজ URL
        },
      };

    case "gallery_product":
      return {
        id: createId("gal"),
        type: "gallery",
        visible: true,
        data: {
          variant: "product",
          title: "পণ্যের আসল ছবি দেখুন",
          subtitle: "",
          images: [], // [{ url, caption }]
        },
      };

    case "compare":
      return {
        id: createId("cmp"),
        type: "compare",
        visible: true,
        data: {
          title: "আমাদের পণ্য বনাম বাজারের সাধারণ পণ্য",
          leftTitle: "আমাদের আসল পণ্য",
          rightTitle: "সাধারণ পণ্য",
          rows: [
            {
              left: "১০০% অরিজিনাল ও প্রিমিয়াম কোয়ালিটি",
              right: "নিম্নমানের ও কপি পণ্য",
            },
            {
              left: "অগ্রিম টাকা ছাড়াই ক্যাশ অন ডেলিভারি",
              right: "অগ্রিম ডেলিভারি চার্জ ও কোনো গ্যারান্টি নেই",
            },
          ],
        },
      };

    case "offer":
      return {
        id: createId("offer"),
        type: "offer",
        visible: true,
        data: {
          title: "আজকের স্পেশাল ডিসকাউন্ট অফার!",
          subtitle: "স্টক শেষ হওয়ার আগেই আপনার অর্ডারটি কনফার্ম করুন",
          highlightText: "কোনো অগ্রিম পেমেন্ট লাগবে না",
          buttonText: "অফারটি লুফে নিন",
          showCountdown: true,
        },
      };

    case "features_list":
      return {
        id: createId("feat_list"),
        type: "features",
        visible: true,
        data: {
          layout: "list",
          title: "পণ্যের মূল বৈশিষ্ট্যসমূহ",
          items: [
            {
              title: "প্রিমিয়াম কোয়ালিটি",
              description: "দীর্ঘস্থায়ী ও নিরাপদ ব্যবহার।",
            },
            {
              title: "সহজ ব্যবহার",
              description: "যেকোনো বয়সের মানুষ সহজেই ব্যবহার করতে পারবেন।",
            },
          ],
        },
      };

    case "features_grid":
      return {
        id: createId("feat_grid"),
        type: "features",
        visible: true,
        data: {
          layout: "grid",
          title: "কেন আমাদের পণ্যটি সবার সেরা?",
          items: [
            {
              title: "শতভাগ যাচাইকৃত",
              description: "প্রতিটি পণ্য পাঠানোর আগে কোয়ালিটি চেক করা হয়।",
            },
            {
              title: "দ্রুত ডেলিভারি",
              description: "ঢাকায় ১-২ দিন ও সারা দেশে ২-৪ দিনে হোম ডেলিভারি।",
            },
            {
              title: "বিনা খরচে রিটার্ন",
              description: "ত্রুটি থাকলে ডেলিভারি ম্যানের সামনেই ফেরত দেওয়ার সুবিধা।",
            },
          ],
        },
      };

    case "steps":
      return {
        id: createId("steps"),
        type: "steps",
        visible: true,
        data: {
          title: "ব্যবহারের সহজ ধাপসমূহ",
          items: [
            { step: "১", title: "প্রথম ধাপ", description: "প্যাকেট খুলে পরিমাণমতো নিন।" },
            { step: "২", title: "দ্বিতীয় ধাপ", description: "নির্দেশনা অনুযায়ী ব্যবহার করুন।" },
            { step: "৩", title: "তৃতীয় ধাপ", description: "নিয়মিত ব্যবহারে সেরা ফলাফল পান।" },
          ],
        },
      };

    case "gallery_use_cases":
      return {
        id: createId("gal_use"),
        type: "gallery",
        visible: true,
        data: {
          variant: "use_cases",
          title: "কোথায় ও কীভাবে ব্যবহার করবেন",
          subtitle: "বাস্তব ব্যবহারের কিছু ছবি",
          images: [],
        },
      };

    case "reviews":
      return {
        id: createId("rev"),
        type: "reviews",
        visible: true,
        data: {
          title: "আমাদের সম্মানিত ক্রেতাদের মতামত",
          autoFetch: true,
        },
      };

    case "video":
      return {
        id: createId("vid"),
        type: "video",
        visible: true,
        data: {
          title: "ভিডিওতে সরাসরি পণ্যটি দেখুন",
          youtubeUrl: "",
        },
      };

    case "faq":
      return {
        id: createId("faq"),
        type: "faq",
        visible: true,
        data: {
          title: "সাধারণ কিছু প্রশ্ন ও উত্তর",
          items: [
            {
              question: "অর্ডার করতে কি অগ্রিম টাকা দিতে হবে?",
              answer:
                "না, অগ্রিম ১ টাকাও দিতে হবে না। পণ্য হাতে পেয়ে দেখে তারপর টাকা পরিশোধ করবেন।",
            },
            {
              question: "ডেলিভারি পেতে কতদিন লাগবে?",
              answer: "ঢাকার ভিতরে ১-২ দিন এবং ঢাকার বাইরে ২-৪ দিনের মধ্যে ডেলিভারি পাবেন।",
            },
          ],
        },
      };

    case "order_form":
      return {
        id: createId("order"),
        type: "order_form",
        visible: true,
        data: {
          title: "অর্ডার করতে নিচের ফর্মটি পূরণ করুন",
          subtitle: "পণ্য হাতে পেয়ে যাচাই করে মূল্য পরিশোধ করুন (Cash on Delivery)",
          buttonText: "অর্ডার কনফার্ম করুন",
        },
      };

    case "cta_button":
      return {
        id: createId("cta"),
        type: "cta_button",
        visible: true,
        data: {
          text: "এখনই ক্যাশ অন ডেলিভারিতে অর্ডার করুন",
          subtext: "স্টক সীমিত — আজই কনফার্ম করুন",
        },
      };

    default:
      return {
        id: createId("sec"),
        type: key,
        visible: true,
        data: {},
      };
  }
}

// ১-ক্লিক পুরো ১৩-সেকশন Preset ফ্লো
const FULL_PRESET_ORDER = [
  "trust_bar",
  "hero",
  "gallery_product",
  "compare",
  "offer",
  "features_list",
  "features_grid",
  "steps",
  "gallery_use_cases",
  "reviews",
  "video",
  "faq",
  "order_form",
];

// ডিফল্ট Cloudinary আপলোডার (যদি প্যারেন্ট থেকে onUploadImage প্রপ না দেওয়া হয়)
async function defaultCloudinaryUpload(file) {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Cloudinary কনফিগ পাওয়া যায়নি। .env.local-এ NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ও NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET দিন অথবা onUploadImage প্রপ পাস করুন।"
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body: formData }
  );
  const data = await res.json();
  if (!res.ok || !data?.secure_url) {
    throw new Error(data?.error?.message || "ছবি আপলোড ব্যর্থ হয়েছে।");
  }
  return data.secure_url;
}

export default function LandingPageBuilder({
  enabled = false,
  onToggleEnabled,
  sections = [],
  onChangeSections,
  productName = "",
  onUploadImage, // অপশনাল: আপনার নিজের Cloudinary আপলোড ফাংশন (file) => Promise<url>
}) {
  const [uploadingId, setUploadingId] = useState(null);
  const [urlDrafts, setUrlDrafts] = useState({});

  const safeSections = Array.isArray(sections) ? sections : [];

  const handleAddSection = (key) => {
    const newSec = createSectionByKey(key, productName);
    onChangeSections([...safeSections, newSec]);
  };

  const handleLoadFullPreset = () => {
    if (
      safeSections.length > 0 &&
      !window.confirm(
        "বর্তমান সেকশনগুলো সরিয়ে নতুন ১৩-সেকশনের ফুল ল্যান্ডিং পেজ Preset লোড করবেন?"
      )
    ) {
      return;
    }
    const preset = FULL_PRESET_ORDER.map((key) =>
      createSectionByKey(key, productName)
    );
    onChangeSections(preset);
    if (!enabled && onToggleEnabled) onToggleEnabled(true);
    toast.success("ফুল ল্যান্ডিং পেজ Preset লোড হয়েছে! এখন টেক্সট ও ছবি বসান।");
  };

  const moveSection = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= safeSections.length) return;
    const copy = [...safeSections];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChangeSections(copy);
  };

  const removeSection = (index) => {
    onChangeSections(safeSections.filter((_, i) => i !== index));
  };

  const toggleVisible = (index) => {
    const copy = [...safeSections];
    const current = copy[index];
    copy[index] = {
      ...current,
      visible: current.visible === false ? true : false,
    };
    onChangeSections(copy);
  };

  const updateSectionData = (index, patch) => {
    const copy = [...safeSections];
    const current = copy[index];
    copy[index] = {
      ...current,
      data: { ...(current.data || {}), ...patch },
    };
    onChangeSections(copy);
  };

  // Hero বা Gallery-তে Cloudinary মাল্টি-ইমেজ আপলোড
  const handleFilesUpload = async (index, files, isGallery = false) => {
    const fileList = Array.from(files || []);
    if (fileList.length === 0) return;

    const section = safeSections[index];
    const uploader = onUploadImage || defaultCloudinaryUpload;
    setUploadingId(section.id);

    try {
      const uploadedUrls = [];
      for (const file of fileList) {
        const url = await uploader(file);
        if (url) uploadedUrls.push(url);
      }

      if (isGallery) {
        const prev = Array.isArray(section.data?.images)
          ? section.data.images
          : [];
        const appended = uploadedUrls.map((url) => ({ url, caption: "" }));
        updateSectionData(index, { images: [...prev, ...appended] });
      } else {
        // Hero সর্বোচ্চ ৪টি ছবি (পুরোনো bannerUrl থাকলে সেটাও রাখবে)
        const prev = Array.isArray(section.data?.images)
          ? section.data.images
          : section.data?.bannerUrl
          ? [section.data.bannerUrl]
          : [];
        const merged = [...prev, ...uploadedUrls].slice(0, 4);
        updateSectionData(index, { images: merged });
      }
      toast.success(`${uploadedUrls.length}টি ছবি সফলভাবে আপলোড হয়েছে।`);
    } catch (err) {
      toast.error(err?.message || "ছবি আপলোড করতে সমস্যা হয়েছে।");
    } finally {
      setUploadingId(null);
    }
  };

  const getBadgeLabel = (sec) => {
    if (sec.type === "features") {
      return sec.data?.layout === "grid"
        ? "বৈশিষ্ট্য (GRID)"
        : "বৈশিষ্ট্য (LIST)";
    }
    if (sec.type === "gallery") {
      return sec.data?.variant === "use_cases"
        ? "GALLERY (USE-CASES)"
        : "GALLERY (ছবি)";
    }
    return SECTION_TITLES[sec.type] || sec.type?.toUpperCase();
  };

  return (
    <div className="bg-white rounded-2xl border border-orange-200/80 p-5 sm:p-6 space-y-5 shadow-2xs">
      {/* হেডার ও Enable টগল */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-orange-100">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 text-orange-500">
            <Sparkles className="w-6 h-6" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">
              ৪. ইন্টিগ্রেটেড ল্যান্ডিং পেজ বিল্ডার
            </h2>
            <p className="text-xs sm:text-sm text-gray-500">
              চালু করলে প্রোডাক্ট পেজ ও ফোকাসড <code className="text-orange-600">/p/slug</code>-এ সেকশনগুলো দেখাবে
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* ১-ক্লিক Preset বাটন */}
          <button
            type="button"
            onClick={handleLoadFullPreset}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Wand2 className="w-4 h-4" />
            <span>১-ক্লিক ফুল Preset লোড করুন</span>
          </button>

          {/* Enable Landing Page চেকবক্স */}
          <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-orange-200 bg-orange-50/70 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(enabled)}
              onChange={(e) => onToggleEnabled?.(e.target.checked)}
              className="w-4 h-4 accent-orange-600 rounded cursor-pointer"
            />
            <span className="text-sm font-bold text-orange-700">
              Enable Landing Page
            </span>
          </label>
        </div>
      </div>

      {/* আপনার চাওয়া সিরিয়ালে সেকশন অ্যাড পিল বাটন */}
      <div className="flex flex-wrap items-center gap-2">
        {SECTION_BUTTONS.map((btn, idx) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => handleAddSection(btn.key)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-gray-200 bg-white hover:border-orange-400 hover:bg-orange-50/60 text-xs sm:text-sm font-semibold text-gray-700 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-orange-500" />
            <span className="text-[11px] text-gray-400 font-bold">
              {idx + 1}.
            </span>
            <span>{btn.label}</span>
          </button>
        ))}
      </div>

      {/* সেকশন লিস্ট / এডিটর */}
      {safeSections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 py-10 px-4 text-center space-y-2">
          <p className="text-sm text-gray-500">
            উপরের বাটন থেকে আপনার পছন্দের ল্যান্ডিং পেজ সেকশন যোগ করুন অথবা এক ক্লিকে পুরো Preset লোড করুন।
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {safeSections.map((sec, index) => {
            const isHidden = sec.visible === false;
            const d = sec.data || {};
            const isUploading = uploadingId === sec.id;

            // Hero ইমেজ নরমালাইজ (পুরোনো bannerUrl সাপোর্টসহ)
            const heroImages = Array.isArray(d.images)
              ? d.images
              : d.bannerUrl
              ? [d.bannerUrl]
              : [];

            return (
              <div
                key={sec.id || index}
                className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition-all ${
                  isHidden
                    ? "bg-gray-50 border-gray-200 opacity-65"
                    : "bg-white border-gray-200"
                }`}
              >
                {/* কার্ড হেডার: নাম + Hide/Show + Up/Down + Delete */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-orange-50 text-orange-600 text-xs font-extrabold tracking-wide">
                      {index + 1}. {getBadgeLabel(sec)}
                    </span>
                    {isHidden && (
                      <span className="px-2.5 py-0.5 rounded-full bg-gray-200 text-gray-600 text-[11px] font-bold">
                        লুকানো
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleVisible(index)}
                      title={isHidden ? "দেখান" : "লুকান"}
                      className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
                    >
                      {isHidden ? (
                        <EyeOff className="w-4 h-4 text-amber-600" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveSection(index, -1)}
                      title="উপরে তুলুন"
                      className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={index === safeSections.length - 1}
                      onClick={() => moveSection(index, 1)}
                      title="নিচে নামান"
                      className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeSection(index)}
                      title="মুছে ফেলুন"
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* === ১. TRUST BAR এডিটর === */}
                {sec.type === "trust_bar" && (
                  <div className="space-y-2.5">
                    {(d.items || []).map((item, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <select
                          value={item.icon || "shield"}
                          onChange={(e) => {
                            const items = [...(d.items || [])];
                            items[i] = { ...items[i], icon: e.target.value };
                            updateSectionData(index, { items });
                          }}
                          className="h-10 px-3 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                        >
                          <option value="truck">Truck (ডেলিভারি)</option>
                          <option value="banknote">Cash (COD)</option>
                          <option value="shield">Shield (আস্থা)</option>
                          <option value="refresh">Return (রিটার্ন)</option>
                          <option value="check">Check (যাচাই)</option>
                        </select>
                        <input
                          type="text"
                          value={item.text || ""}
                          onChange={(e) => {
                            const items = [...(d.items || [])];
                            items[i] = { ...items[i], text: e.target.value };
                            updateSectionData(index, { items });
                          }}
                          placeholder="ট্রাস্ট ব্যাজের লেখা"
                          className="flex-1 h-10 px-3.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSectionData(index, {
                              items: (d.items || []).filter((_, idx) => idx !== i),
                            })
                          }
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSectionData(index, {
                          items: [
                            ...(d.items || []),
                            { icon: "check", text: "" },
                          ],
                        })
                      }
                      className="text-xs font-bold text-orange-600 hover:underline cursor-pointer"
                    >
                      + আরও ব্যাজ যোগ করুন
                    </button>
                  </div>
                )}

                {/* === ২. HERO এডিটর (মাল্টি-ইমেজ + Cloudinary আপলোড) === */}
                {sec.type === "hero" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={d.title || ""}
                        onChange={(e) =>
                          updateSectionData(index, { title: e.target.value })
                        }
                        placeholder="হিরো শিরোনাম"
                        className="h-11 px-4 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
                      />
                      <input
                        type="text"
                        value={d.buttonText || ""}
                        onChange={(e) =>
                          updateSectionData(index, {
                            buttonText: e.target.value,
                          })
                        }
                        placeholder="এখনই অর্ডার করুন"
                        className="h-11 px-4 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
                      />
                    </div>

                    <input
                      type="text"
                      value={d.subtitle || ""}
                      onChange={(e) =>
                        updateSectionData(index, { subtitle: e.target.value })
                      }
                      placeholder="সাবটাইটেল"
                      className="w-full h-11 px-4 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
                    />

                    {/* মাল্টিপল ব্যানার ছবি (৩-৪টা) */}
                    <div className="rounded-xl bg-gray-50 border border-gray-200 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-gray-700">
                          ব্যানার ছবি ({heroImages.length}/৪টি — Cloudinary আপলোড বা URL)
                        </span>

                        {heroImages.length < 4 && (
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold cursor-pointer">
                            {isUploading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Upload className="w-3.5 h-3.5" />
                            )}
                            <span>Cloudinary আপলোড</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              disabled={isUploading}
                              className="hidden"
                              onChange={(e) => {
                                handleFilesUpload(index, e.target.files, false);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        )}
                      </div>

                      {/* ম্যানুয়াল URL যোগ */}
                      {heroImages.length < 4 && (
                        <div className="flex gap-2">
                          <input
                            type="url"
                            value={urlDrafts[sec.id] || ""}
                            onChange={(e) =>
                              setUrlDrafts((prev) => ({
                                ...prev,
                                [sec.id]: e.target.value,
                              }))
                            }
                            placeholder="অথবা ছবির Cloudinary URL পেস্ট করে যোগ করুন"
                            className="flex-1 h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs focus:outline-none focus:border-orange-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const u = (urlDrafts[sec.id] || "").trim();
                              if (!u) return;
                              updateSectionData(index, {
                                images: [...heroImages, u].slice(0, 4),
                              });
                              setUrlDrafts((prev) => ({
                                ...prev,
                                [sec.id]: "",
                              }));
                            }}
                            className="px-3 h-9 rounded-lg bg-gray-900 text-white text-xs font-semibold cursor-pointer"
                          >
                            যোগ করুন
                          </button>
                        </div>
                      )}

                      {/* আপলোড করা ছবির প্রিভিউ */}
                      {heroImages.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {heroImages.map((imgUrl, imgIdx) => (
                            <div
                              key={imgIdx}
                              className="relative group rounded-xl overflow-hidden border border-gray-200 bg-white aspect-square"
                            >
                              <img
                                src={imgUrl}
                                alt={`Hero ${imgIdx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateSectionData(index, {
                                    images: heroImages.filter(
                                      (_, i) => i !== imgIdx
                                    ),
                                  })
                                }
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xs cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* === ৩ ও ৯. GALLERY (Product & Use-cases) === */}
                {sec.type === "gallery" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={d.title || ""}
                        onChange={(e) =>
                          updateSectionData(index, { title: e.target.value })
                        }
                        placeholder="গ্যালারি শিরোনাম"
                        className="sm:col-span-2 h-10 px-3.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
                      />
                      <select
                        value={d.variant || "product"}
                        onChange={(e) =>
                          updateSectionData(index, { variant: e.target.value })
                        }
                        className="h-10 px-3 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      >
                        <option value="product">পণ্যের ছবি (Product)</option>
                        <option value="use_cases">ব্যবহারের ক্ষেত্র (Use-cases)</option>
                      </select>
                    </div>

                    <div className="rounded-xl bg-gray-50 border border-gray-200 p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-gray-700">
                          গ্যালারি ছবি ({(d.images || []).length}টি)
                        </span>
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold cursor-pointer">
                          {isUploading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>ছবি আপলোড করুন</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={isUploading}
                            className="hidden"
                            onChange={(e) => {
                              handleFilesUpload(index, e.target.files, true);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={urlDrafts[sec.id] || ""}
                          onChange={(e) =>
                            setUrlDrafts((prev) => ({
                              ...prev,
                              [sec.id]: e.target.value,
                            }))
                          }
                          placeholder="অথবা ছবির URL পেস্ট করুন"
                          className="flex-1 h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const u = (urlDrafts[sec.id] || "").trim();
                            if (!u) return;
                            updateSectionData(index, {
                              images: [
                                ...(d.images || []),
                                { url: u, caption: "" },
                              ],
                            });
                            setUrlDrafts((prev) => ({
                              ...prev,
                              [sec.id]: "",
                            }));
                          }}
                          className="px-3 h-9 rounded-lg bg-gray-900 text-white text-xs font-semibold cursor-pointer"
                        >
                          যোগ করুন
                        </button>
                      </div>

                      {(d.images || []).length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {(d.images || []).map((imgObj, i) => {
                            const url =
                              typeof imgObj === "string" ? imgObj : imgObj.url;
                            const caption =
                              typeof imgObj === "string"
                                ? ""
                                : imgObj.caption || "";
                            return (
                              <div
                                key={i}
                                className="rounded-xl border border-gray-200 bg-white p-2 space-y-2"
                              >
                                <div className="relative aspect-video rounded-lg overflow-hidden bg-gray-100">
                                  <img
                                    src={url}
                                    alt={caption || `Gallery ${i + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSectionData(index, {
                                        images: (d.images || []).filter(
                                          (_, idx) => idx !== i
                                        ),
                                      })
                                    }
                                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  value={caption}
                                  onChange={(e) => {
                                    const next = [...(d.images || [])];
                                    next[i] = { url, caption: e.target.value };
                                    updateSectionData(index, { images: next });
                                  }}
                                  placeholder="ক্যাপশন (ঐচ্ছিক)"
                                  className="w-full h-8 px-2.5 rounded-lg border border-gray-200 text-xs"
                                />
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* === ৪. COMPARE এডিটর === */}
                {sec.type === "compare" && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={d.title || ""}
                      onChange={(e) =>
                        updateSectionData(index, { title: e.target.value })
                      }
                      placeholder="তুলনা শিরোনাম"
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={d.leftTitle || ""}
                        onChange={(e) =>
                          updateSectionData(index, { leftTitle: e.target.value })
                        }
                        placeholder="আমাদের পণ্য (বাম হেডার)"
                        className="h-10 px-3.5 rounded-xl border border-emerald-300 bg-emerald-50/40 text-xs font-bold"
                      />
                      <input
                        type="text"
                        value={d.rightTitle || ""}
                        onChange={(e) =>
                          updateSectionData(index, {
                            rightTitle: e.target.value,
                          })
                        }
                        placeholder="সাধারণ পণ্য (ডান হেডার)"
                        className="h-10 px-3.5 rounded-xl border border-red-200 bg-red-50/40 text-xs font-bold"
                      />
                    </div>
                    {(d.rows || []).map((row, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.left || ""}
                          onChange={(e) => {
                            const rows = [...(d.rows || [])];
                            rows[i] = { ...rows[i], left: e.target.value };
                            updateSectionData(index, { rows });
                          }}
                          placeholder="আমাদের সুবিধা"
                          className="flex-1 h-9 px-3 rounded-lg border border-gray-300 text-xs"
                        />
                        <input
                          type="text"
                          value={row.right || ""}
                          onChange={(e) => {
                            const rows = [...(d.rows || [])];
                            rows[i] = { ...rows[i], right: e.target.value };
                            updateSectionData(index, { rows });
                          }}
                          placeholder="সাধারণ পণ্যের অসুবিধা"
                          className="flex-1 h-9 px-3 rounded-lg border border-gray-300 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSectionData(index, {
                              rows: (d.rows || []).filter((_, idx) => idx !== i),
                            })
                          }
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSectionData(index, {
                          rows: [...(d.rows || []), { left: "", right: "" }],
                        })
                      }
                      className="text-xs font-bold text-orange-600 hover:underline cursor-pointer"
                    >
                      + নতুন তুলনা লাইন যোগ করুন
                    </button>
                  </div>
                )}

                {/* === ৫. OFFER এডিটর === */}
                {sec.type === "offer" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={d.title || ""}
                      onChange={(e) =>
                        updateSectionData(index, { title: e.target.value })
                      }
                      placeholder="অফার শিরোনাম"
                      className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    <input
                      type="text"
                      value={d.buttonText || ""}
                      onChange={(e) =>
                        updateSectionData(index, { buttonText: e.target.value })
                      }
                      placeholder="বাটনের লেখা (যেমন: অফারটি লুফে নিন)"
                      className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    <input
                      type="text"
                      value={d.subtitle || ""}
                      onChange={(e) =>
                        updateSectionData(index, { subtitle: e.target.value })
                      }
                      placeholder="অফারের সাবটাইটেল"
                      className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    <input
                      type="text"
                      value={d.highlightText || ""}
                      onChange={(e) =>
                        updateSectionData(index, {
                          highlightText: e.target.value,
                        })
                      }
                      placeholder="হাইলাইট ব্যাজ (যেমন: অগ্রিম ১ টাকাও লাগবে না)"
                      className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={d.showCountdown !== false}
                        onChange={(e) =>
                          updateSectionData(index, {
                            showCountdown: e.target.checked,
                          })
                        }
                        className="accent-orange-600"
                      />
                      <span>লাইভ কাউন্টডাউন টাইমার দেখান</span>
                    </label>
                  </div>
                )}

                {/* === ৬ ও ৭. FEATURES (List & Grid) === */}
                {sec.type === "features" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={d.title || ""}
                        onChange={(e) =>
                          updateSectionData(index, { title: e.target.value })
                        }
                        placeholder="সেকশন শিরোনাম"
                        className="sm:col-span-2 h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                      />
                      <select
                        value={d.layout || "list"}
                        onChange={(e) =>
                          updateSectionData(index, { layout: e.target.value })
                        }
                        className="h-10 px-3 rounded-xl border border-gray-300 text-xs font-semibold bg-white"
                      >
                        <option value="list">List ভিউ</option>
                        <option value="grid">Grid কার্ড ভিউ</option>
                      </select>
                    </div>

                    {(d.items || []).map((item, i) => (
                      <div
                        key={i}
                        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                      >
                        <input
                          type="text"
                          value={item.title || ""}
                          onChange={(e) => {
                            const items = [...(d.items || [])];
                            items[i] = { ...items[i], title: e.target.value };
                            updateSectionData(index, { items });
                          }}
                          placeholder="পয়েন্টের শিরোনাম"
                          className="sm:w-1/3 h-9 px-3 rounded-lg border border-gray-300 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={item.description || ""}
                          onChange={(e) => {
                            const items = [...(d.items || [])];
                            items[i] = {
                              ...items[i],
                              description: e.target.value,
                            };
                            updateSectionData(index, { items });
                          }}
                          placeholder="সংক্ষিপ্ত বিবরণ"
                          className="flex-1 h-9 px-3 rounded-lg border border-gray-300 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSectionData(index, {
                              items: (d.items || []).filter(
                                (_, idx) => idx !== i
                              ),
                            })
                          }
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg self-end sm:self-center cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSectionData(index, {
                          items: [
                            ...(d.items || []),
                            { title: "", description: "" },
                          ],
                        })
                      }
                      className="text-xs font-bold text-orange-600 hover:underline cursor-pointer"
                    >
                      + নতুন বৈশিষ্ট্য যোগ করুন
                    </button>
                  </div>
                )}

                {/* === ৮. STEPS এডিটর === */}
                {sec.type === "steps" && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={d.title || ""}
                      onChange={(e) =>
                        updateSectionData(index, { title: e.target.value })
                      }
                      placeholder="শিরোনাম (যেমন: ব্যবহারের সহজ ধাপসমূহ)"
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    {(d.items || []).map((st, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={st.step || String(i + 1)}
                          onChange={(e) => {
                            const items = [...(d.items || [])];
                            items[i] = { ...items[i], step: e.target.value };
                            updateSectionData(index, { items });
                          }}
                          className="w-12 h-9 px-2 text-center rounded-lg border border-orange-300 bg-orange-50 text-xs font-bold"
                        />
                        <input
                          type="text"
                          value={st.title || ""}
                          onChange={(e) => {
                            const items = [...(d.items || [])];
                            items[i] = { ...items[i], title: e.target.value };
                            updateSectionData(index, { items });
                          }}
                          placeholder="ধাপের শিরোনাম"
                          className="w-1/3 h-9 px-3 rounded-lg border border-gray-300 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          value={st.description || ""}
                          onChange={(e) => {
                            const items = [...(d.items || [])];
                            items[i] = {
                              ...items[i],
                              description: e.target.value,
                            };
                            updateSectionData(index, { items });
                          }}
                          placeholder="ধাপের বিবরণ"
                          className="flex-1 h-9 px-3 rounded-lg border border-gray-300 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSectionData(index, {
                              items: (d.items || []).filter(
                                (_, idx) => idx !== i
                              ),
                            })
                          }
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSectionData(index, {
                          items: [
                            ...(d.items || []),
                            {
                              step: String((d.items || []).length + 1),
                              title: "",
                              description: "",
                            },
                          ],
                        })
                      }
                      className="text-xs font-bold text-orange-600 hover:underline cursor-pointer"
                    >
                      + নতুন ধাপ যোগ করুন
                    </button>
                  </div>
                )}

                {/* === ১০. REVIEWS (Auto) === */}
                {sec.type === "reviews" && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={d.title || ""}
                      onChange={(e) =>
                        updateSectionData(index, { title: e.target.value })
                      }
                      placeholder="রিভিউ সেকশনের শিরোনাম"
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    <p className="text-xs text-gray-500">
                      এই পণ্যের অ্যাপ্রুভড কাস্টমার রিভিউগুলো ডেটাবেস থেকে অটোমেটিক এখানে দেখাবে।
                    </p>
                  </div>
                )}

                {/* === ১১. VIDEO === */}
                {sec.type === "video" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={d.title || ""}
                      onChange={(e) =>
                        updateSectionData(index, { title: e.target.value })
                      }
                      placeholder="ভিডিও শিরোনাম"
                      className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    <input
                      type="url"
                      value={d.youtubeUrl || ""}
                      onChange={(e) =>
                        updateSectionData(index, { youtubeUrl: e.target.value })
                      }
                      placeholder="YouTube ভিডিও লিংক (https://youtube.com/...)"
                      className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                  </div>
                )}

                {/* === ১২. FAQ === */}
                {sec.type === "faq" && (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={d.title || ""}
                      onChange={(e) =>
                        updateSectionData(index, { title: e.target.value })
                      }
                      placeholder="FAQ শিরোনাম"
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    {(d.items || []).map((fq, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={fq.question || ""}
                            onChange={(e) => {
                              const items = [...(d.items || [])];
                              items[i] = {
                                ...items[i],
                                question: e.target.value,
                              };
                              updateSectionData(index, { items });
                            }}
                            placeholder="প্রশ্ন লিখুন"
                            className="flex-1 h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs font-semibold"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateSectionData(index, {
                                items: (d.items || []).filter(
                                  (_, idx) => idx !== i
                                ),
                              })
                            }
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={fq.answer || ""}
                          onChange={(e) => {
                            const items = [...(d.items || [])];
                            items[i] = { ...items[i], answer: e.target.value };
                            updateSectionData(index, { items });
                          }}
                          placeholder="উত্তর লিখুন"
                          className="w-full p-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        updateSectionData(index, {
                          items: [
                            ...(d.items || []),
                            { question: "", answer: "" },
                          ],
                        })
                      }
                      className="text-xs font-bold text-orange-600 hover:underline cursor-pointer"
                    >
                      + নতুন প্রশ্ন যোগ করুন
                    </button>
                  </div>
                )}

                {/* === ১৩. ORDER FORM === */}
                {sec.type === "order_form" && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={d.title || ""}
                        onChange={(e) =>
                          updateSectionData(index, { title: e.target.value })
                        }
                        placeholder="অর্ডার ফর্মের শিরোনাম"
                        className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                      />
                      <input
                        type="text"
                        value={d.buttonText || ""}
                        onChange={(e) =>
                          updateSectionData(index, {
                            buttonText: e.target.value,
                          })
                        }
                        placeholder="বাটনের লেখা (অর্ডার কনফার্ম করুন)"
                        className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                      />
                    </div>
                    <input
                      type="text"
                      value={d.subtitle || ""}
                      onChange={(e) =>
                        updateSectionData(index, { subtitle: e.target.value })
                      }
                      placeholder="সাবটাইটেল"
                      className="w-full h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                      ফর্মের ID অটোমেটিক <code>#order</code> থাকবে, শিপিং চার্জ অ্যাডমিন সেটিংস থেকে আসবে এবং সাবমিট করলে আপনার বর্তমান COD Checkout API-তে অর্ডার তৈরি হবে।
                    </p>
                  </div>
                )}

                {/* === ১৪. CTA BUTTON === */}
                {sec.type === "cta_button" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={d.text || ""}
                      onChange={(e) =>
                        updateSectionData(index, { text: e.target.value })
                      }
                      placeholder="CTA বাটনের লেখা"
                      className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                    <input
                      type="text"
                      value={d.subtext || ""}
                      onChange={(e) =>
                        updateSectionData(index, { subtext: e.target.value })
                      }
                      placeholder="নিচের ছোট লেখা (ঐচ্ছিক)"
                      className="h-10 px-3.5 rounded-xl border border-gray-300 text-sm"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}