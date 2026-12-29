"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { HOME_PRODUCT_SECTIONS, isHomeSectionTag } from "@/lib/homeProductSections";
import { SECTION_THEMES } from "@/lib/sectionThemes";
import VariantBuilder from "./VariantBuilder";
import { formatVariantSize, normalizeVariantSizes, readVariantSize, variantOptionKey } from "@/lib/productVariants";
import { FREE_DELIVERY_TAG, hasFreeDelivery } from "@/lib/productDelivery";
import {
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Loader2,
  Sparkles,
  Eye,
  EyeOff,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import ProductHighlights from "../shop/ProductHighlights";
import Image from "next/image";
import ImageUploader from "./ImageUploader";
import { getCategories } from "@/services/category.service";
import {
  createAdminProduct,
  updateAdminProduct,
  uploadAdminProductImage,
} from "@/services/admin.service";

const TiptapEditor = dynamic(() => import("./TiptapEditor"), {
  ssr: false,
  loading: () => (
    <div className="h-44 rounded-xl border border-gray-200 bg-gray-50 p-4 text-xs text-gray-400">
      এডিটর লোড হচ্ছে...
    </div>
  ),
});

const variantCombinationKey = (color, size) =>
  JSON.stringify([variantOptionKey("color", color), variantOptionKey("size", size)]);

function splitVariantValues(input) {
  const values = new Map();
  for (const value of input.split(",").map((part) => part.trim()).filter(Boolean)) {
    if (!values.has(value.toLowerCase())) values.set(value.toLowerCase(), value);
  }
  return values.size ? [...values.values()] : [""];
}

// আপনার চাওয়া হুবহু সিরিয়ালে বাটন তালিকা
const BLOCK_BUTTONS = [
  { key: "TRUST_BAR", type: "TRUST_BAR", label: "Trust Bar" },
  { key: "HERO", type: "HERO", label: "Hero ব্যানার" },
  { key: "GALLERY_PRODUCT", type: "GALLERY", variant: "product", label: "Gallery (ছবি)" },
  { key: "COMPARE", type: "COMPARE", label: "তুলনা (Compare)" },
  { key: "SPECIAL_OFFER", type: "SPECIAL_OFFER", label: "স্পেশাল অফার (Offer)" },
  { key: "FEATURES_LIST", type: "FEATURES", layout: "list", label: "বৈশিষ্ট্য (List)" },
  { key: "FEATURES_GRID", type: "FEATURES", layout: "grid", label: "বৈশিষ্ট্য (Grid)" },
  { key: "STEPS", type: "STEPS", label: "ধাপসমূহ (Steps)" },
  { key: "GALLERY_USE_CASES", type: "GALLERY", variant: "use_cases", label: "Gallery (Use-cases)" },
  { key: "REVIEWS", type: "REVIEWS", label: "কাস্টমার রিভিউ (Auto)" },
  { key: "VIDEO", type: "VIDEO", label: "YouTube ভিডিও" },
  { key: "FAQ", type: "FAQ", label: "প্রশ্ন-উত্তর (FAQ)" },
  { key: "ORDER_FORM", type: "ORDER_FORM", label: "অর্ডার ফর্ম (Order Form)" },
  { key: "CTA_BUTTON", type: "CTA_BUTTON", label: "CTA বাটন" },
  // পুরোনো প্রোডাক্টের জন্য অপশনাল ব্লক
  { key: "RICH_TEXT", type: "RICH_TEXT", label: "বিবরণ (Tiptap)" },
  { key: "WHY_CHOOSE", type: "WHY_CHOOSE", label: "কেন আমাদের পণ্য?" },
  { key: "USER_MANUAL", type: "USER_MANUAL", label: "ব্যবহারবিধি" },
];

// ১-ক্লিক ১৩-সেকশন Preset ক্রম
const FULL_PRESET_KEYS = [
  "TRUST_BAR",
  "HERO",
  "GALLERY_PRODUCT",
  "COMPARE",
  "SPECIAL_OFFER",
  "FEATURES_LIST",
  "FEATURES_GRID",
  "STEPS",
  "GALLERY_USE_CASES",
  "REVIEWS",
  "VIDEO",
  "FAQ",
  "ORDER_FORM",
];

function createEmptyBlock(key, productName = "") {
  switch (key) {
    case "TRUST_BAR":
      return {
        type: "TRUST_BAR",
        isVisible: true,
        content: {
          items: [
            { icon: "truck", text: "সারা দেশে দ্রুত হোম ডেলিভারি" },
            { icon: "banknote", text: "১০০% ক্যাশ অন ডেলিভারি" },
            { icon: "shield", text: "পণ্য হাতে পেয়ে যাচাই করে পেমেন্ট" },
            { icon: "refresh", text: "সহজ রিটার্ন সুবিধা" },
          ],
        },
      };

    case "HERO":
      return {
        type: "HERO",
        isVisible: true,
        content: {
          title: productName || "",
          subtitle: "",
          imageUrl: "",
          images: [], // ৩-৪টি Cloudinary ইমেজ URL
          ctaText: "এখনই অর্ডার করুন",
        },
      };

    case "GALLERY_PRODUCT":
      return {
        type: "GALLERY",
        isVisible: true,
        content: {
          variant: "product",
          title: "পণ্যের আসল ছবি দেখুন",
          subtitle: "",
          images: [], // [{ url, caption }]
        },
      };

    case "GALLERY_USE_CASES":
      return {
        type: "GALLERY",
        isVisible: true,
        content: {
          variant: "use_cases",
          title: "কোথায় ও কীভাবে ব্যবহার করবেন",
          subtitle: "বাস্তব ব্যবহারের কিছু ছবি",
          images: [],
        },
      };

    case "COMPARE":
      return {
        type: "COMPARE",
        isVisible: true,
        content: {
          title: "তুলনা করে দেখুন",
          ourLabel: "আমাদের আসল পণ্য",
          otherLabel: "বাজারের সাধারণ পণ্য",
          items: [
            {
              label: "মান ও গ্যারান্টি",
              ours: "১০০% অরিজিনাল ও যাচাইকৃত",
              others: "নিম্নমানের ও কোনো গ্যারান্টি নেই",
            },
          ],
        },
      };

    case "SPECIAL_OFFER":
      return {
        type: "SPECIAL_OFFER",
        isVisible: true,
        content: {
          title: "আজকের স্পেশাল ডিসকাউন্ট অফার!",
          subtitle: "অফারটি শেষ হওয়ার আগেই অর্ডার কনফার্ম করুন",
          badge: "সীমিত সময়ের অফার",
          originalPrice: "",
          offerPrice: "",
          validUntil: "",
          ctaText: "অফারটি নিন",
          showCountdown: true,
        },
      };

    case "FEATURES_LIST":
      return {
        type: "FEATURES",
        isVisible: true,
        content: {
          layout: "list",
          title: "পণ্যের মূল বৈশিষ্ট্যসমূহ",
          items: [{ icon: "✓", title: "", text: "" }],
        },
      };

    case "FEATURES_GRID":
      return {
        type: "FEATURES",
        isVisible: true,
        content: {
          layout: "grid",
          title: "কেন এই পণ্যটি সবার সেরা?",
          items: [{ icon: "★", title: "", text: "" }],
        },
      };

    case "STEPS":
      return {
        type: "STEPS",
        isVisible: true,
        content: {
          title: "ব্যবহারের সহজ ধাপসমূহ",
          items: [
            { step: "১", title: "প্রথম ধাপ", text: "" },
            { step: "২", title: "দ্বিতীয় ধাপ", text: "" },
            { step: "৩", title: "তৃতীয় ধাপ", text: "" },
          ],
        },
      };

    case "REVIEWS":
      return {
        type: "REVIEWS",
        isVisible: true,
        content: {
          title: "আমাদের সম্মানিত ক্রেতাদের মতামত",
          mode: "auto",
        },
      };

    case "VIDEO":
      return {
        type: "VIDEO",
        isVisible: true,
        content: { title: "ভিডিওতে সরাসরি দেখুন", youtubeUrl: "" },
      };

    case "FAQ":
      return {
        type: "FAQ",
        isVisible: true,
        content: {
          title: "সাধারণ কিছু প্রশ্ন ও উত্তর",
          items: [
            {
              q: "অর্ডার করতে কি অগ্রিম টাকা দিতে হবে?",
              a: "না, অগ্রিম ১ টাকাও লাগবে না। পণ্য হাতে পেয়ে দেখে তারপর টাকা দেবেন।",
            },
          ],
        },
      };

    case "ORDER_FORM":
      return {
        type: "ORDER_FORM",
        isVisible: true,
        content: {
          title: "অর্ডার করতে নিচের ফর্মটি পূরণ করুন",
          subtitle: "অগ্রিম পেমেন্ট ছাড়াই ১০০% ক্যাশ অন ডেলিভারি",
          ctaText: "অর্ডার কনফার্ম করুন",
        },
      };

    case "CTA_BUTTON":
      return {
        type: "CTA_BUTTON",
        isVisible: true,
        content: {
          text: "এখনই ক্যাশ অন ডেলিভারিতে অর্ডার করুন",
          subtext: "স্টক সীমিত — আজই কনফার্ম করুন",
        },
      };

    case "RICH_TEXT":
      return { type: "RICH_TEXT", isVisible: true, content: { html: "" } };

    case "WHY_CHOOSE":
      return {
        type: "WHY_CHOOSE",
        isVisible: true,
        content: {
          title: "কেন আমাদের পণ্য বেছে নেবেন?",
          items: [{ icon: "✓", title: "", text: "" }],
        },
      };

    case "USER_MANUAL":
      return {
        type: "USER_MANUAL",
        isVisible: true,
        content: {
          title: "ব্যবহারবিধি",
          intro: "",
          items: [{ title: "", text: "" }],
        },
      };

    default:
      return { type: key, isVisible: true, content: {} };
  }
}

// স্লাগের শুরু ও শেষের বাড়তি '-' অটোমেটিক মুছে দেবে
function makeSlug(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function appendLandingImages(section, urls) {
  const { content } = section;
  const currentImages = Array.isArray(content.images)
    ? content.images
    : content.imageUrl ? [content.imageUrl] : [];

  if (section.type === "GALLERY") {
    const images = [...currentImages, ...urls.map((url) => ({ url, caption: "" }))];
    return { ...section, content: { ...content, images } };
  }

  const images = [...currentImages, ...urls].slice(0, 4);
  return { ...section, content: { ...content, images, imageUrl: images[0] || "" } };
}

// Hero ও Gallery ছবিও প্রোডাক্ট ছবির মতো authenticated admin endpoint দিয়ে আপলোড হবে।
async function uploadProductLandingImage(file) {
  const formData = new FormData();
  formData.append("image", file);

  const response = await uploadAdminProductImage(formData);
  const image = response?.data;
  if (!image?.url) {
    throw new Error("ছবি আপলোডের সঠিক তথ্য পাওয়া যায়নি।");
  }
  return image.url;
}

export default function ProductForm({ initialData = null }) {
  const router = useRouter();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const isEdit = Boolean(initialData?.id);
  const initialTags = Array.isArray(initialData?.tags) ? initialData.tags : [];

  const { data: catRes } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: getCategories,
  });
  const categories = Array.isArray(catRes?.data) ? catRes.data : [];

  const [form, setForm] = useState({
    name: initialData?.name || "",
    slug: initialData?.slug || "",
    categoryId: initialData?.categoryId || "",
    shortDesc: initialData?.shortDesc || "",
    basePrice: initialData?.basePrice ?? "",
    salePrice: initialData?.salePrice ?? "",
    stock: initialData?.stock ?? 0,
    lowStockThreshold: initialData?.lowStockThreshold ?? 5,
    allowPreorder: Boolean(initialData?.allowPreorder),
    isFeatured: Boolean(initialData?.isFeatured),
    isActive: initialData ? initialData.isActive !== false : true,
    brand: initialData?.brand || "",
    tagsText: initialTags.filter((tag) => !isHomeSectionTag(tag) && tag !== FREE_DELIVERY_TAG).join(", "),
    freeDelivery: hasFreeDelivery(initialData),
    homeSectionTags: initialTags.filter(isHomeSectionTag),
    serialOrder: initialData?.serialOrder ?? 0,
    videoUrl: initialData?.videoUrl || "",
    seoTitle: initialData?.seoTitle || "",
    seoDesc: initialData?.seoDesc || "",
    landingEnabled: Boolean(initialData?.landingEnabled),
  });

  const [existingImages, setExistingImages] = useState(initialData?.images || []);
  const [uploadingProductImages, setUploadingProductImages] = useState(0);
  const [colorImages, setColorImages] = useState(() => Object.fromEntries(
    (initialData?.variants || []).filter((v) => v.color && v.imageUrl)
      .map((v) => [variantOptionKey("color", v.color), v.imageUrl])
  ));
  const [variants, setVariants] = useState(() =>
    normalizeVariantSizes(initialData?.variants || []).map((variant) => {
      const size = readVariantSize(variant.size);
      return {
        id: variant.id,
        key: variant.id,
        compact: true,
        kind: variant.color || variant.size ? "options" : "package",
        name: variant.name || "",
        color: variant.color || "",
        size: size.value,
        measurement: size.type,
        sku: variant.sku || "",
        price: variant.price ?? "",
        salePrice: variant.salePrice ?? "",
        stock: variant.stock ?? 0,
      };
    })
  );
  const nextVariantKey = useRef(0);

  const [landingSections, setLandingSections] = useState(() =>
    (initialData?.landingSections || []).map((section, index) => {
      const content = section.content ?? section.data ?? {};
      return {
        key: `saved-${index}`,
        type: section.type,
        isVisible: section.isVisible !== false && section.visible !== false,
        content: section.type === "GALLERY" && !Array.isArray(content.images)
          ? {
              ...content,
              images: (Array.isArray(content.items) ? content.items : []).map((item) =>
                typeof item === "string" ? item : { ...item, url: item?.image || item?.url }
              ),
            }
          : content,
      };
    })
  );
  const nextBlockKey = useRef(0);

  const [uploadingBlockKey, setUploadingBlockKey] = useState(null);
  const [urlDrafts, setUrlDrafts] = useState({});

  const saveMutation = useMutation({
    mutationFn: (formData) =>
      isEdit
        ? updateAdminProduct(initialData.id, formData)
        : createAdminProduct(formData),
    onSuccess: (response, submittedForm) => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["products-infinite"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });

      const signature = ({ name, price, salePrice, stock }) => JSON.stringify([
        name,
        Number(price),
        salePrice == null ? null : Number(salePrice),
        Number(stock),
      ]);
      const submittedVariants = JSON.parse(submittedForm.get("variants"));
      const savedVariants = response?.data?.variants ?? [];
      const submittedOptions = submittedVariants.map(signature).sort();
      const savedOptions = savedVariants.map(signature).sort();

      if (JSON.stringify(submittedOptions) !== JSON.stringify(savedOptions)) {
        toast.error(t(
          "সেভের পর API-তে ভ্যারিয়েন্ট, দাম ও স্টক মিলেনি। তথ্য যাচাই করে আবার চেষ্টা করুন।",
          "The API returned different variant, price, or stock data after saving. Check the values and try again."
        ));
        return;
      }

      toast.success(isEdit ? "প্রোডাক্ট আপডেট হয়েছে!" : "নতুন প্রোডাক্ট তৈরি হয়েছে!");
      router.push("/admin/products");
    },
    onError: (err) => toast.error(err?.message || "প্রোডাক্ট সেভ করতে সমস্যা হয়েছে।"),
  });

  const handleCopyLandingLink = () => {
    if (!form.slug.trim()) {
      toast.error("আগে প্রোডাক্টের স্লাগ দিন।");
      return;
    }
    const base =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (typeof window !== "undefined" ? window.location.origin : "");
    const link = `${base}/p/${form.slug.trim()}`;
    navigator.clipboard.writeText(link);
    toast.success(`ল্যান্ডিং লিংক কপি হয়েছে: ${link}`);
  };

  // ভ্যারিয়েন্ট হেল্পার
  const generateRows = (rows) => {
    const additions = rows.map((row) => ({
      ...row, key: nextVariantKey.current++, compact: true,
      sku: "", price: form.basePrice, salePrice: form.salePrice ?? "", stock: 0,
    }));
    setVariants((current) => [...current, ...additions]);
  };

  const variantStock = variants.reduce((sum, row) => sum + Number(row.stock || 0), 0);
  const prices = variants.map((row) => Number(row.price)).filter((price) => price > 0);
  const fallbackPrice = prices.length ? Math.min(...prices) : "";

  const addVariant = () => {
    const key = nextVariantKey.current++;
    setVariants((current) => [
      ...current,
      { key, kind: "options", name: "", color: "", size: "", measurement: "custom", sku: "", price: "", salePrice: "", stock: 0 },
    ]);
  };

  const addAirPumpVariants = () => {
    const regularPrice = Math.max(Number(form.basePrice) || 0, 1850);
    setVariants([
      { name: "Digital", salePrice: 1850, stock: 96 },
      { name: "Analog", salePrice: 1750, stock: 208 },
    ].map((variant) => ({
      ...variant,
      key: nextVariantKey.current++,
      kind: "package",
      color: "",
      size: "",
      measurement: "custom",
      sku: "",
      price: regularPrice,
    })));
  };

  const updateVariant = (idx, field, value) =>
    setVariants((current) => current.map((v, i) => (i === idx ? { ...v, [field]: value } : v)));

  const removeVariant = (idx) =>
    setVariants((current) => current.filter((_, i) => i !== idx));

  const generateVariantCombinations = (idx) => {
    const variant = variants[idx];
    const colors = splitVariantValues(variant.color);
    const sizes = splitVariantValues(variant.size);
    const sizesByKey = new Map();
    for (const size of sizes) {
      const formatted = formatVariantSize(size, variant.measurement);
      if (formatted === null) {
        toast.error(t("সাইজের জন্য শূন্যের চেয়ে বড় সংখ্যা লিখুন।", "Enter positive numbers for the measurements."));
        return;
      }
      sizesByKey.set(variantOptionKey("size", formatted), size);
    }
    const combinations = colors.flatMap((color) => [...sizesByKey.values()].map((size) => ({ color, size })));
    const keyFor = ({ color, size, measurement = variant.measurement }) =>
      variantCombinationKey(color, formatVariantSize(size, measurement));
    const existing = new Set(
      variants
        .filter((row, index) => index !== idx && row.kind === "options")
        .map(keyFor)
    );
    const [first, ...rest] = combinations;
    if (existing.has(keyFor(first))) {
      toast.error(t("প্রথম রং ও সাইজের কম্বিনেশনটি আগে থেকেই আছে।", "The first color and size combination already exists."));
      return;
    }
    const generated = rest
      .filter((combination) => !existing.has(keyFor(combination)))
      .map((combination) => ({
        ...variant,
        ...combination,
        id: undefined,
        key: nextVariantKey.current++,
        sku: "",
        stock: 0,
      }));
    setVariants([
      ...variants.slice(0, idx),
      { ...variant, ...first },
      ...generated,
      ...variants.slice(idx + 1),
    ]);
  };

  // ল্যান্ডিং সেকশন হেল্পার
  const createBlock = (type) => ({
    ...createEmptyBlock(type, form.name),
    key: `new-${nextBlockKey.current++}`,
  });

  const addBlock = (type) => {
    const block = createBlock(type);
    setLandingSections((prev) => [...prev, block]);
  };

  const loadFullPreset = () => {
    if (
      landingSections.length > 0 &&
      !window.confirm(
        "বর্তমান সেকশনগুলো সরিয়ে নতুন ১৩-সেকশনের ফুল ল্যান্ডিং পেজ Preset লোড করবেন?"
      )
    ) {
      return;
    }
    setLandingSections(FULL_PRESET_KEYS.map(createBlock));
    setForm((prev) => ({ ...prev, landingEnabled: true }));
    toast.success("ফুল ১৩-সেকশন Preset লোড হয়েছে! এখন টেক্সট ও ছবি বসান।");
  };

  const updateBlockContent = (idx, nextContent) =>
    setLandingSections((prev) =>
      prev.map((b, i) => (i === idx ? { ...b, content: nextContent } : b))
    );

  const toggleBlockVisibility = (idx) =>
    setLandingSections((prev) =>
      prev.map((b, i) => (i === idx ? { ...b, isVisible: !b.isVisible } : b))
    );

  const moveBlock = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= landingSections.length) return;
    const copy = [...landingSections];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setLandingSections(copy);
  };

  const removeBlock = (idx) =>
    setLandingSections((prev) => prev.filter((_, i) => i !== idx));

  const handleProductImageUpload = async (file, isPrimary) => {
    setUploadingProductImages((prev) => prev + 1);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const response = await uploadAdminProductImage(formData);
      const image = response?.data;
      if (!image?.url || !image?.publicId) {
        throw new Error("ছবি আপলোডের সঠিক তথ্য পাওয়া যায়নি।");
      }

      setExistingImages((prev) => [...prev, { ...image, isPrimary }]);
    } finally {
      setUploadingProductImages((prev) => Math.max(0, prev - 1));
    }
  };

  // Hero (সর্বোচ্চ ৪টি) ও Gallery-র জন্য Cloudinary মাল্টি-আপলোড
  const handleBlockImagesUpload = async (blockKey, files) => {
    const fileList = Array.from(files || []);
    if (fileList.length === 0 || uploadingBlockKey !== null) return;

    setUploadingBlockKey(blockKey);
    try {
      const urls = [];
      for (const file of fileList) {
        const url = await uploadProductLandingImage(file);
        if (url) urls.push(url);
      }

      setLandingSections((prev) => prev.map((section) =>
        section.key === blockKey ? appendLandingImages(section, urls) : section
      ));
      toast.success(`${urls.length}টি ছবি সফলভাবে আপলোড হয়েছে।`);
    } catch (err) {
      toast.error(err?.message || "ছবি আপলোড করতে সমস্যা হয়েছে।");
    } finally {
      setUploadingBlockKey(null);
    }
  };

  const addBlockImageUrl = (section) => {
    const url = (urlDrafts[section.key] || "").trim();
    if (!url) return;
    setLandingSections((prev) => prev.map((block) =>
      block.key === section.key ? appendLandingImages(block, [url]) : block
    ));
    setUrlDrafts((prev) => ({ ...prev, [section.key]: "" }));
  };

  const getBlockDisplayName = (sec) => {
    if (sec.type === "FEATURES") {
      return sec.content?.layout === "grid" ? "FEATURES (GRID)" : "FEATURES (LIST)";
    }
    if (sec.type === "GALLERY") {
      return sec.content?.variant === "use_cases"
        ? "GALLERY (USE-CASES)"
        : "GALLERY (ছবি)";
    }
    return sec.type;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (uploadingProductImages > 0 || uploadingBlockKey !== null) {
      toast.error("ছবি আপলোড শেষ হলে প্রোডাক্ট সেভ করুন।");
      return;
    }

    if (!form.name.trim() || !form.slug.trim() || !form.categoryId) {
      toast.error("পণ্যের নাম, স্লাগ এবং ক্যাটাগরি বাধ্যতামূলক।");
      return;
    }

    if (!(Number(form.basePrice || fallbackPrice) > 0)) {
      toast.error("সঠিক মূল দাম (Base Price) দিন।");
      return;
    }

    const tags = form.tagsText
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag && !isHomeSectionTag(tag) && tag !== FREE_DELIVERY_TAG);

    const formattedVariants = [];
    const combinations = new Set();
    for (const [idx, variant] of variants.entries()) {
      const isPackage = variant.kind === "package";
      const color = isPackage ? "" : variant.color.trim();
      if (!isPackage && (color.includes(",") || variant.size.includes(","))) {
        toast.error(t(
          "ভ্যারিয়েন্ট সেভ করার আগে ‘কম্বিনেশন বানান’ চাপুন।",
          "Select ‘Generate combinations’ before saving variants with comma-separated options."
        ));
        return;
      }
      const size = isPackage ? "" : formatVariantSize(variant.size, variant.measurement);
      if (size === null) {
        toast.error(t("সাইজের জন্য শূন্যের চেয়ে বড় সংখ্যা লিখুন।", "Enter a positive number for the measurement."));
        return;
      }
      const name = isPackage ? variant.name.trim() : [color, size].filter(Boolean).join(" / ");
      const price = Number(variant.price);
      const salePrice = variant.salePrice === "" ? null : Number(variant.salePrice);
      const stock = Number(variant.stock);

      if (!name || !Number.isInteger(price) || price <= 0 ||
          (salePrice !== null && (!Number.isInteger(salePrice) || salePrice < 0 || salePrice > price)) ||
          variant.stock === "" || !Number.isInteger(stock) || stock < 0) {
        toast.error(t(
          `ভ্যারিয়েন্ট ${idx + 1}-এর রং, সাইজ বা প্যাকেজের নাম এবং সঠিক দাম ও স্টক দিন।`,
          `For variant ${idx + 1}, enter a color, size or package name and valid prices and stock.`
        ));
        return;
      }

      if (!isPackage) {
        const combination = variantCombinationKey(color, size);
        if (combinations.has(combination)) {
          toast.error(t("একই রং ও সাইজ একবারই যোগ করুন।", "Add each color and size combination only once."));
          return;
        }
        combinations.add(combination);
      }

      formattedVariants.push({
        ...(variant.id ? { id: variant.id } : {}),
        name,
        color: color || null,
        imageUrl: color ? existingImages.find((image) =>
          image.url === colorImages[variantOptionKey("color", color)]
        )?.url ?? null : null,
        size: size || null,
        sku: variant.sku.trim() || null,
        price,
        salePrice,
        stock,
      });
    }

    const formattedSections = landingSections.map((section, sortOrder) => {
      const url = (urlDrafts[section.key] || "").trim();
      const { type, content, isVisible } = url ? appendLandingImages(section, [url]) : section;
      return { type, content, sortOrder, isVisible };
    });

    const formData = new FormData();
    formData.append("name", form.name.trim());
    formData.append("slug", makeSlug(form.slug));
    formData.append("categoryId", form.categoryId);
    formData.append("shortDesc", form.shortDesc.trim());
    formData.append("basePrice", String(Number(form.basePrice || fallbackPrice)));
    if (form.salePrice !== "" && form.salePrice !== null) {
      formData.append("salePrice", String(Number(form.salePrice)));
    }
    formData.append("stock", String(variants.length ? variantStock : Number(form.stock) || 0));
    formData.append("lowStockThreshold", String(Number(form.lowStockThreshold) || 5));
    formData.append("allowPreorder", String(form.allowPreorder));
    formData.append("isFeatured", String(form.isFeatured));
    formData.append("isActive", String(form.isActive));
    formData.append("brand", form.brand.trim());
    formData.append("serialOrder", String(Number(form.serialOrder) || 0));
    formData.append("videoUrl", form.videoUrl.trim());
    formData.append("seoTitle", form.seoTitle.trim());
    formData.append("seoDesc", form.seoDesc.trim());
    formData.append("landingEnabled", String(form.landingEnabled));

    formData.append("tags", JSON.stringify([
      ...tags,
      ...form.homeSectionTags,
      ...(form.freeDelivery ? [FREE_DELIVERY_TAG] : []),
    ]));
    formData.append("variants", JSON.stringify(formattedVariants));
    formData.append("landingSections", JSON.stringify(formattedSections));
    formData.append("existingImages", JSON.stringify(existingImages));

    saveMutation.mutate(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl pb-12">
      {/* টপবার */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {isEdit ? "প্রোডাক্ট এডিট করুন" : "নতুন প্রোডাক্ট যোগ করুন"}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            প্রোডাক্টের তথ্য, ছবি, ভ্যারিয়েন্ট ও মাল্টি-সেকশন ল্যান্ডিং পেজ এক জায়গা থেকে সাজান
          </p>
        </div>

        <div className="flex items-center gap-2">
          {form.landingEnabled && form.slug && (
            <button
              type="button"
              onClick={handleCopyLandingLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-orange-300 text-orange-600 hover:bg-orange-50 text-xs sm:text-sm font-semibold rounded-xl cursor-pointer"
            >
              <Copy className="w-4 h-4" />
              <span>Copy Landing Link</span>
            </button>
          )}

          <button
            type="submit"
            disabled={saveMutation.isPending || uploadingProductImages > 0 || uploadingBlockKey !== null}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white text-sm font-bold rounded-xl shadow-xs cursor-pointer"
          >
            {saveMutation.isPending || uploadingProductImages > 0 || uploadingBlockKey !== null ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>
              {uploadingProductImages > 0
                ? "ছবি আপলোড হচ্ছে..."
                : isEdit
                ? "আপডেট করুন"
                : "পাবলিশ করুন"}
            </span>
          </button>
        </div>
      </div>

      {/* ১. মূল তথ্য */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
        <h2 className="font-bold text-gray-900 text-sm sm:text-base pb-2 border-b border-gray-100">
          ১. প্রোডাক্টের মূল তথ্য
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              পণ্যের নাম *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name,
                  slug: isEdit ? prev.slug : makeSlug(name) || prev.slug,
                }));
              }}
              placeholder="যেমন: স্টেইনলেস স্টিল রুটি বেলন সেট"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              URL স্লাগ (ইংরেজিতে) *
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: makeSlug(e.target.value) })}
              placeholder="roti-belon-set"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              ক্যাটাগরি *
            </label>
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:border-orange-500"
            >
              <option value="">ক্যাটাগরি নির্বাচন করুন</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.parentId ? `↳ ${cat.name}` : cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                ব্র্যান্ড (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                সিরিয়াল অর্ডার
              </label>
              <input
                type="number"
                value={form.serialOrder}
                onChange={(e) => setForm({ ...form, serialOrder: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
              />
            </div>
          </div>

          <fieldset className="sm:col-span-2">
            <legend className="mb-1 text-xs font-semibold text-gray-700">
              {t("হোমপেজে কোথায় দেখাবেন", "Show on homepage")}
            </legend>
            <div className="flex flex-wrap gap-2">
              {HOME_PRODUCT_SECTIONS.map(({ tag, label, labelEn }) => (
                <label
                  key={tag}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3 text-xs font-medium text-gray-700 has-checked:border-orange-300 has-checked:bg-orange-50"
                >
                  <input
                    type="checkbox"
                    checked={form.homeSectionTags.includes(tag)}
                    onChange={({ target: { checked } }) =>
                      setForm((previous) => ({
                        ...previous,
                        homeSectionTags: checked
                          ? [...previous.homeSectionTags, tag]
                          : previous.homeSectionTags.filter((selected) => selected !== tag),
                      }))
                    }
                    className="size-4 accent-orange-600"
                  />
                  {t(label, labelEn)}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              সংক্ষিপ্ত বিবরণ (Short Description)
            </label>
            <textarea
              rows={5}
              placeholder="One feature per line"
              value={form.shortDesc}
              onChange={(e) => setForm({ ...form, shortDesc: e.target.value })}
              className="w-full p-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500 resize-none"
            />
            <ProductHighlights description={form.shortDesc} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              ট্যাগস (কমা দিয়ে আলাদা করুন)
            </label>
            <input
              type="text"
              value={form.tagsText}
              onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
              placeholder="kitchen, steel, best-seller"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              প্রোডাক্ট YouTube ভিডিও লিংক (ঐচ্ছিক)
            </label>
            <input
              type="url"
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              placeholder="https://youtube.com/watch?v=..."
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>
        </div>
      </section>

      {/* ২. দাম, স্টক ও ছবি */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-5">
        <h2 className="font-bold text-gray-900 text-sm sm:text-base pb-2 border-b border-gray-100">
          ২. দাম, স্টক ও ছবি
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("রেগুলার দাম (৳)", "Regular price (৳)")} {variants.length ? "" : "*"}
            </label>
            <input
              type="number"
              min="1"
              required={!variants.length}
              placeholder={String(fallbackPrice)}
              value={form.basePrice}
              onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              ডিসকাউন্ট দাম (৳)
            </label>
            <input
              type="number"
              min="0"
              value={form.salePrice}
              onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
              placeholder="ঐচ্ছিক"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              স্টক পরিমাণ
            </label>
            <input
              type="number"
              min="0"
              readOnly={variants.length > 0}
              value={variants.length ? variantStock : form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              লো-স্টক অ্যালার্ট
            </label>
            <input
              type="number"
              min="1"
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm"
            />
          </div>
        </div>

        <label className="flex items-start gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-800">
          <input
            type="checkbox"
            checked={form.freeDelivery}
            onChange={(e) => setForm({ ...form, freeDelivery: e.target.checked })}
            className="mt-1 accent-orange-600"
          />
          <span>
            <span className="block font-semibold">{t("ফ্রি ডেলিভারি", "Free delivery")}</span>
            <span className="block text-xs text-gray-600">
              {t("চালু থাকলে এই পণ্যে ডেলিভারি চার্জ লাগবে না।", "Waive the delivery charge for this product.")}
            </span>
          </span>
        </label>

        <div className="flex flex-wrap gap-5 text-sm text-gray-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="accent-orange-600"
            />
            <span>অ্যাক্টিভ</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              className="accent-orange-600"
            />
            <span>ফিচার্ড পণ্য</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.allowPreorder}
              onChange={(e) => setForm({ ...form, allowPreorder: e.target.checked })}
              className="accent-orange-600"
            />
            <span>স্টক ০ হলে প্রি-অর্ডার চালু</span>
          </label>
        </div>

        <ImageUploader
          existingImages={existingImages}
          onExistingChange={setExistingImages}
          onUploadImage={handleProductImageUpload}
        />
      </section>

      {/* ৩. ভ্যারিয়েন্ট (ঐচ্ছিক) */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-gray-100">
          <div>
            <h2 className="font-bold text-gray-900 text-sm sm:text-base">
              {t("৩. প্রোডাক্ট ভ্যারিয়েন্ট (ঐচ্ছিক)", "3. Product variants (optional)")}
            </h2>
            <p className="text-xs text-gray-500">
              {t(
                "টেমপ্লেট দিয়ে একসঙ্গে তৈরি করুন অথবা একটি করে যোগ করুন। নতুন সারিতে মূল দাম কপি হবে, স্টক শুরু হবে ০ থেকে।",
                "Use a template or add one at a time. Generated rows copy the base prices and start with zero stock."
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {initialData?.slug === "car-air-pump" && variants.length === 0 && (
              <button
                type="button"
                onClick={addAirPumpVariants}
                className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-800 hover:bg-orange-100"
              >
                {t("ডিজিটাল ও অ্যানালগ যোগ", "Add Digital and Analog")}
              </button>
            )}
            <button
              type="button"
              onClick={addVariant}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-gray-900 hover:bg-orange-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t("ভ্যারিয়েন্ট যোগ", "Add variant")}</span>
            </button>
          </div>
        </div>

        <VariantBuilder variants={variants} onGenerate={generateRows} />

        {existingImages.length > 0 && [...new Map(variants
          .filter((v) => v.kind === "options" && v.color.trim() && !v.color.includes(","))
          .map((v) => [variantOptionKey("color", v.color), v.color.trim()])
        )].map(([key, color]) => (
          <fieldset key={key} className="flex flex-wrap items-center gap-2">
            <legend className="mb-2 text-sm font-semibold">{color} {t("রঙের ছবি", "image")}</legend>
            {existingImages.map(({ url }, index) => (
              <button
                key={url}
                type="button"
                aria-pressed={colorImages[key] === url}
                onClick={() => setColorImages((prev) => ({ ...prev, [key]: prev[key] === url ? null : url }))}
                className="rounded-lg border-2 border-gray-200 p-1 aria-pressed:border-orange-500"
              >
                <Image unoptimized src={url} width={52} height={52} alt={color + " " + (index + 1)} className="size-13 object-contain" />
              </button>
            ))}
          </fieldset>
        ))}
        {variants.length > 0 && (
          <div className="space-y-2">
            {variants.map((v, idx) => (
              <div
                key={v.key}
                className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5"
              >
                <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
                  {v.compact ? (
                    <button type="button" onClick={() => updateVariant(idx, "compact", false)}
                      className="min-h-10 text-left text-sm font-bold text-slate-800 wrap-anywhere hover:text-orange-700">
                      {v.kind === "package" ? v.name : [v.color, formatVariantSize(v.size, v.measurement)].filter(Boolean).join(" / ")}
                      <span className="block text-xs font-medium text-orange-700">{t("এডিট / SKU", "Edit / SKU")}</span>
                    </button>
                  ) : (
                  <label className="block min-w-0 text-xs font-semibold text-gray-700">
                    {t("ভ্যারিয়েন্টের ধরন", "Variant type")}
                    <select
                      value={v.kind}
                      onChange={(e) => updateVariant(idx, "kind", e.target.value)}
                      className="mt-1 block h-8 w-full rounded-lg border border-gray-300 bg-white px-2 font-normal focus:border-orange-500 focus:outline-none"
                    >
                      <option value="options">{t("রং / সাইজ", "Color / size")}</option>
                      <option value="package">{t("প্যাকেজ / অন্য ধরন", "Package / other")}</option>
                    </select>
                  </label>
                  )}
                  <button
                    type="button"
                    onClick={() => removeVariant(idx)}
                    aria-label={t("ভ্যারিয়েন্ট মুছুন", "Remove variant")}
                    className="col-start-2 row-start-1 justify-self-end rounded-lg p-2 text-red-500 hover:bg-red-50 sm:col-start-5 sm:mt-5 sm:self-start"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {!v.compact && v.kind === "options" && (
                    <label className="block min-w-0 text-xs font-semibold text-gray-700">
                      {t("সাইজের একক", "Size unit")}
                      <select
                        value={v.measurement}
                        onChange={(e) => updateVariant(idx, "measurement", e.target.value)}
                        className="mt-1 block h-8 w-full rounded-lg border border-gray-300 bg-white px-2 font-normal focus:border-orange-500 focus:outline-none"
                      >
                        <option value="custom">{t("সাধারণ (M, L, XL)", "Custom (M, L, XL)")}</option>
                        <option value="ml">{t("ধারণক্ষমতা (mL)", "Capacity (mL)")}</option>
                        <option value="in">{t("মাপ (ইঞ্চি)", "Dimensions (inches)")}</option>
                      </select>
                    </label>
                  )}
                  {[
                    ...(v.kind === "options"
                      ? [
                          { field: "color", label: t("রং", "Color"), placeholder: t("লাল, সবুজ", "Red, Green") },
                          v.measurement === "ml"
                            ? { field: "size", label: t("ধারণক্ষমতা (mL)", "Capacity (mL)"), placeholder: "250, 300" }
                            : v.measurement === "in"
                              ? { field: "size", label: t("মাপ (ইঞ্চি)", "Size (inches)"), placeholder: "8, 10, 12.5" }
                              : { field: "size", label: t("সাইজ", "Size"), placeholder: "M, L, XL" },
                        ]
                      : [{ field: "name", label: t("নাম", "Name"), placeholder: t("যেমন ২ পিস", "e.g. 2 pieces"), required: true }]),
                    { field: "sku", label: "SKU" },
                    { field: "price", label: t("দাম (৳)", "Price (৳)"), min: 1, required: true },
                    { field: "salePrice", label: t("অফার দাম (৳)", "Sale price (৳)"), min: 0 },
                    { field: "stock", label: t("স্টক", "Stock"), min: 0, required: true },
                  ].filter(({ field }) => !v.compact || ["price", "salePrice", "stock"].includes(field)).map(({ field, label, placeholder, min, required }) => (
                    <label key={field} className="block min-w-0 text-xs font-semibold text-gray-700">
                      {label}
                      <input
                        type={min === undefined ? "text" : "number"}
                        min={min}
                        required={required}
                        placeholder={placeholder}
                        value={v[field]}
                        onChange={(e) => updateVariant(idx, field, e.target.value)}
                        className="mt-1 block h-8 w-full rounded-lg border border-gray-300 bg-white px-2 font-normal focus:border-orange-500 focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
                {v.kind === "options" && (v.color.includes(",") || v.size.includes(",")) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => generateVariantCombinations(idx)}
                      className="rounded-lg border border-orange-300 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-100"
                    >
                      {t("কম্বিনেশন বানান", "Generate combinations")}
                    </button>
                    <p className="text-xs text-gray-600">
                      {t(
                        "প্রতিটি রং ও সাইজের জোড়া আলাদা সারি হবে। নতুন সারির স্টক শুরুতে ০ থাকবে।",
                        "Each color and size pairing gets its own row. New rows start with zero stock."
                      )}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ৪. ইন্টিগ্রেটেড ল্যান্ডিং পেজ বিল্ডার (আপগ্রেডেড lp.asokini.com ফ্লো) */}
      <section className="bg-white rounded-2xl border border-orange-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-orange-100">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-orange-500" />
            <div>
              <h2 className="font-bold text-gray-900 text-sm sm:text-base">
                ৪. ইন্টিগ্রেটেড ল্যান্ডিং পেজ বিল্ডার
              </h2>
              <p className="text-xs text-gray-500">
                চালু করলে প্রোডাক্ট পেজ ও ফোকাসড <code>/p/{form.slug || "slug"}</code>-এ সেকশনগুলো দেখাবে
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadFullPreset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>১-ক্লিক ফুল Preset</span>
            </button>

            <label className="flex items-center gap-2 text-sm font-bold text-orange-700 cursor-pointer bg-orange-50 px-3.5 py-2 rounded-xl border border-orange-200">
              <input
                type="checkbox"
                checked={form.landingEnabled}
                onChange={(e) => setForm({ ...form, landingEnabled: e.target.checked })}
                className="accent-orange-600 w-4 h-4"
              />
              <span>Enable Landing Page</span>
            </label>
          </div>
        </div>

        {form.landingEnabled && (
          <div className="space-y-4">
            {/* আপনার চাওয়া সিরিয়ালে নতুন ব্লক যোগ করার বাটন */}
            <div className="flex flex-wrap gap-2">
              {BLOCK_BUTTONS.map((b, bIdx) => (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => addBlock(b.key)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-300 bg-gray-50 hover:bg-orange-50 hover:border-orange-400 text-xs font-semibold text-gray-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-orange-600" />
                  {bIdx < 13 && (
                    <span className="text-[10px] text-gray-400 font-bold">
                      {bIdx + 1}.
                    </span>
                  )}
                  <span>{b.label}</span>
                </button>
              ))}
            </div>

            {/* যুক্ত করা ব্লকগুলোর এডিটর */}
            {landingSections.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-6 border border-dashed border-gray-200 rounded-xl">
                উপরের বাটন থেকে আপনার পছন্দের ল্যান্ডিং পেজ সেকশন যোগ করুন অথবা <strong>১-ক্লিক ফুল Preset</strong> চাপুন।
              </p>
            ) : (
              <div className="space-y-4">
                {landingSections.map((sec, idx) => {
                  const isHidden = sec.isVisible === false;
                  const isUploading = uploadingBlockKey === sec.key;
                  const heroImages = Array.isArray(sec.content?.images)
                    ? sec.content.images
                    : sec.content?.imageUrl
                    ? [sec.content.imageUrl]
                    : [];

                  return (
                    <div
                      key={sec.key}
                      className={`rounded-xl border p-4 space-y-3 transition-opacity ${
                        isHidden
                          ? "border-gray-200 bg-gray-100/70 opacity-65"
                          : "border-gray-200 bg-gray-50/70"
                      }`}
                    >
                      <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-orange-700 bg-orange-100 px-2.5 py-0.5 rounded-md">
                            {idx + 1}. {getBlockDisplayName(sec)}
                          </span>
                          {isHidden && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-200 text-gray-600">
                              লুকানো
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleBlockVisibility(idx)}
                            className="p-1 text-gray-500 hover:text-gray-900 cursor-pointer"
                            title={isHidden ? "দেখান" : "লুকান"}
                          >
                            {isHidden ? (
                              <EyeOff className="w-4 h-4 text-amber-600" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBlock(idx, -1)}
                            className="p-1 text-gray-500 hover:text-gray-900 cursor-pointer"
                            title="উপরে তুলুন"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveBlock(idx, 1)}
                            className="p-1 text-gray-500 hover:text-gray-900 cursor-pointer"
                            title="নিচে নামান"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBlock(idx)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded cursor-pointer"
                            title="মুছুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-3">
                        <label className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs font-semibold text-gray-700">
                          <span>এই সেকশনের কালার কম্বিনেশন</span>
                          <select
                            value={sec.content.theme || "default"}
                            onChange={(e) =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                theme: e.target.value,
                              })
                            }
                            className="h-9 sm:w-56 px-3 rounded-lg border border-gray-300 bg-white"
                          >
                            {Object.entries(SECTION_THEMES).map(([key, theme]) => (
                              <option key={key} value={key}>
                                {theme.label}
                              </option>
                            ))}
                          </select>
                          <span
                            aria-label="নির্বাচিত রঙের নমুনা"
                            className="h-7 w-7 rounded-md border border-gray-300"
                            style={{
                              backgroundColor:
                                SECTION_THEMES[sec.content.theme || "default"]
                                  ?.swatch || SECTION_THEMES.default.swatch,
                            }}
                          />
                        </label>

                        {sec.content.theme === "custom" && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {[
                              ["bgColor", "ব্যাকগ্রাউন্ড"],
                              ["textColor", "লেখার রং"],
                              ["accentColor", "অ্যাকসেন্ট"],
                            ].map(([field, label]) => (
                              <label
                                key={field}
                                className="flex items-center gap-2 text-xs font-medium text-gray-600"
                              >
                                <input
                                  type="color"
                                  value={sec.content[field] || (
                                    field === "bgColor"
                                      ? "#ffffff"
                                      : field === "textColor"
                                      ? "#111827"
                                      : "#ea580c"
                                  )}
                                  onChange={(e) =>
                                    updateBlockContent(idx, {
                                      ...sec.content,
                                      [field]: e.target.value,
                                    })
                                  }
                                  className="h-8 w-10 cursor-pointer rounded border border-gray-300 p-0.5"
                                />
                                <span>{label}</span>
                              </label>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* TRUST_BAR ব্লক */}
                      {sec.type === "TRUST_BAR" && (
                        <div className="space-y-2">
                          {(sec.content.items || []).map((item, i) => (
                            <div key={i} className="flex items-center gap-2">
                              <select
                                value={item.icon || "shield"}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[i] = { ...item, icon: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              >
                                <option value="truck">Truck (ডেলিভারি)</option>
                                <option value="banknote">Cash (COD)</option>
                                <option value="shield">Shield (আস্থা)</option>
                                <option value="refresh">Return (রিটার্ন)</option>
                                <option value="check">Check (যাচাই)</option>
                              </select>
                              <input
                                type="text"
                                placeholder="ট্রাস্ট ব্যাজের লেখা"
                                value={item.text || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[i] = { ...item, text: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="flex-1 h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlockContent(idx, {
                                    ...sec.content,
                                    items: (sec.content.items || []).filter((_, j) => j !== i),
                                  })
                                }
                                className="text-red-500 p-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                items: [...(sec.content.items || []), { icon: "check", text: "" }],
                              })
                            }
                            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                          >
                            + আরও ট্রাস্ট ব্যাজ যোগ করুন
                          </button>
                        </div>
                      )}

                      {/* HERO ব্লক (মাল্টি-ইমেজ ৩-৪টা + Cloudinary আপলোড) */}
                      {sec.type === "HERO" && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              placeholder="হিরো শিরোনাম"
                              value={sec.content.title || ""}
                              onChange={(e) =>
                                updateBlockContent(idx, { ...sec.content, title: e.target.value })
                              }
                              className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                            />
                            <input
                              type="text"
                              placeholder="এখনই অর্ডার করুন"
                              value={sec.content.ctaText || ""}
                              onChange={(e) =>
                                updateBlockContent(idx, { ...sec.content, ctaText: e.target.value })
                              }
                              className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                            />
                            <input
                              type="text"
                              placeholder="সাবটাইটেল"
                              value={sec.content.subtitle || ""}
                              onChange={(e) =>
                                updateBlockContent(idx, {
                                  ...sec.content,
                                  subtitle: e.target.value,
                                })
                              }
                              className="sm:col-span-2 h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                            />
                          </div>

                          {/* ৩-৪টি ব্যানার ছবি (Cloudinary upload + URL) */}
                          <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-gray-700">
                                ব্যানার ছবি ({heroImages.length}/৪টি)
                              </span>
                              {heroImages.length < 4 && (
                                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer">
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
                                      disabled={uploadingBlockKey !== null}
                                    className="hidden"
                                    onChange={(e) => {
                                      handleBlockImagesUpload(sec.key, e.target.files);
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                              )}
                            </div>

                            {heroImages.length < 4 && (
                              <div className="flex gap-2">
                                <input
                                  type="url"
                                  value={urlDrafts[sec.key] || ""}
                                  onChange={(e) =>
                                    setUrlDrafts((prev) => ({
                                      ...prev,
                                      [sec.key]: e.target.value,
                                    }))
                                  }
                                  placeholder="অথবা Cloudinary ছবির URL পেস্ট করে যোগ করুন"
                                  className="flex-1 h-9 px-3 rounded-lg border border-gray-300 text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => addBlockImageUrl(sec)}
                                  className="px-3 h-9 rounded-lg bg-gray-900 text-white text-xs font-semibold cursor-pointer"
                                >
                                  যোগ করুন
                                </button>
                              </div>
                            )}

                            {heroImages.length > 0 && (
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {heroImages.map((imgUrl, imgIdx) => (
                                  <div
                                    key={imgIdx}
                                    className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 bg-gray-50"
                                  >
                                    <img
                                      src={imgUrl}
                                      alt={`Hero ${imgIdx + 1}`}
                                      className="w-full h-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextImages = heroImages.filter((_, j) => j !== imgIdx);
                                        updateBlockContent(idx, {
                                          ...sec.content,
                                          images: nextImages,
                                          imageUrl: nextImages[0] || "",
                                        });
                                      }}
                                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* GALLERY ব্লক (Product এবং Use-cases) */}
                      {sec.type === "GALLERY" && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              placeholder="গ্যালারি শিরোনাম"
                              value={sec.content.title || ""}
                              onChange={(e) =>
                                updateBlockContent(idx, { ...sec.content, title: e.target.value })
                              }
                              className="sm:col-span-2 h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                            />
                            <select
                              value={sec.content.variant === "use_cases" ? "use_cases" : "product"}
                              onChange={(e) =>
                                updateBlockContent(idx, {
                                  ...sec.content,
                                  variant: e.target.value,
                                })
                              }
                              className="h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold"
                            >
                              <option value="product">পণ্যের ছবি (Product)</option>
                              <option value="use_cases">ব্যবহারের ক্ষেত্র (Use-cases)</option>
                            </select>
                          </div>

                          <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-gray-700">
                                গ্যালারি ছবি ({(sec.content.images || []).length}টি)
                              </span>
                              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer">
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
                                  disabled={uploadingBlockKey !== null}
                                  className="hidden"
                                  onChange={(e) => {
                                    handleBlockImagesUpload(sec.key, e.target.files);
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                            </div>

                            <div className="flex gap-2">
                              <input
                                type="url"
                                value={urlDrafts[sec.key] || ""}
                                onChange={(e) =>
                                  setUrlDrafts((prev) => ({
                                    ...prev,
                                    [sec.key]: e.target.value,
                                  }))
                                }
                                placeholder="অথবা ছবির URL পেস্ট করুন"
                                className="flex-1 h-9 px-3 rounded-lg border border-gray-300 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => addBlockImageUrl(sec)}
                                className="px-3 h-9 rounded-lg bg-gray-900 text-white text-xs font-semibold cursor-pointer"
                              >
                                যোগ করুন
                              </button>
                            </div>

                            {(sec.content.images || []).length > 0 && (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                {(sec.content.images || []).map((imgObj, i) => {
                                  const url = typeof imgObj === "string" ? imgObj : imgObj.url;
                                  const caption =
                                    typeof imgObj === "string" ? "" : imgObj.caption || "";
                                  return (
                                    <div
                                      key={i}
                                      className="rounded-lg border border-gray-200 p-2 space-y-1.5"
                                    >
                                      <div className="relative aspect-video rounded overflow-hidden bg-gray-100">
                                        <img
                                          src={url}
                                          alt={caption || `Gallery ${i + 1}`}
                                          className="w-full h-full object-cover"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateBlockContent(idx, {
                                              ...sec.content,
                                              images: (sec.content.images || []).filter(
                                                (_, j) => j !== i
                                              ),
                                            })
                                          }
                                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center cursor-pointer"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                      <input
                                        type="text"
                                        value={caption}
                                        onChange={(e) => {
                                          const next = [...(sec.content.images || [])];
                                          next[i] = { url, caption: e.target.value };
                                          updateBlockContent(idx, {
                                            ...sec.content,
                                            images: next,
                                          });
                                        }}
                                        placeholder="ক্যাপশন (ঐচ্ছিক)"
                                        className="w-full h-8 px-2 rounded border border-gray-200 text-xs"
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* COMPARE ব্লক */}
                      {sec.type === "COMPARE" && (
                        <div className="space-y-3">
                          <input
                            type="text"
                            placeholder="সেকশনের শিরোনাম"
                            value={sec.content.title || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, title: e.target.value })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              placeholder="আমাদের পণ্যের কলাম"
                              value={sec.content.ourLabel || ""}
                              onChange={(e) =>
                                updateBlockContent(idx, {
                                  ...sec.content,
                                  ourLabel: e.target.value,
                                })
                              }
                              className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                            />
                            <input
                              type="text"
                              placeholder="অন্য পণ্যের কলাম"
                              value={sec.content.otherLabel || ""}
                              onChange={(e) =>
                                updateBlockContent(idx, {
                                  ...sec.content,
                                  otherLabel: e.target.value,
                                })
                              }
                              className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                            />
                          </div>
                          {(sec.content.items || []).map((item, itemIdx) => (
                            <div key={itemIdx} className="grid grid-cols-12 gap-2 items-center">
                              <input
                                type="text"
                                placeholder="বৈশিষ্ট্য"
                                value={item.label || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[itemIdx] = { ...item, label: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-4 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <input
                                type="text"
                                placeholder="আমাদের পণ্য"
                                value={item.ours || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[itemIdx] = { ...item, ours: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-3 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <input
                                type="text"
                                placeholder="অন্য পণ্য"
                                value={item.others || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[itemIdx] = { ...item, others: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-3 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlockContent(idx, {
                                    ...sec.content,
                                    items: sec.content.items.filter((_, i) => i !== itemIdx),
                                  })
                                }
                                className="col-span-2 text-red-500 p-1 justify-self-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                items: [
                                  ...(sec.content.items || []),
                                  { label: "", ours: "", others: "" },
                                ],
                              })
                            }
                            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                          >
                            + তুলনার সারি যোগ করুন
                          </button>
                        </div>
                      )}

                      {/* SPECIAL_OFFER ব্লক */}
                      {sec.type === "SPECIAL_OFFER" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="অফারের শিরোনাম"
                            value={sec.content.title || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, title: e.target.value })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <input
                            type="text"
                            placeholder="ব্যাজ (যেমন: সীমিত সময়ের অফার)"
                            value={sec.content.badge || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, badge: e.target.value })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <input
                            type="text"
                            placeholder="অফারের বিবরণ"
                            value={sec.content.subtitle || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, subtitle: e.target.value })
                            }
                            className="sm:col-span-2 h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <input
                            type="number"
                            min="0"
                            placeholder="আগের দাম"
                            value={sec.content.originalPrice || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                originalPrice: e.target.value,
                              })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <input
                            type="number"
                            min="0"
                            placeholder="অফার মূল্য"
                            value={sec.content.offerPrice || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                offerPrice: e.target.value,
                              })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <input
                            type="text"
                            placeholder="অফারের মেয়াদ (যেমন: আজ রাত ১২টা পর্যন্ত)"
                            value={sec.content.validUntil || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                validUntil: e.target.value,
                              })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <input
                            type="text"
                            placeholder="বাটনের লেখা"
                            value={sec.content.ctaText || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, ctaText: e.target.value })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                        </div>
                      )}

                      {/* FEATURES ব্লক (List & Grid) */}
                      {sec.type === "FEATURES" && (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              placeholder="সেকশন শিরোনাম"
                              value={sec.content.title || ""}
                              onChange={(e) =>
                                updateBlockContent(idx, {
                                  ...sec.content,
                                  title: e.target.value,
                                })
                              }
                              className="sm:col-span-2 h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                            />
                            <select
                              value={sec.content.layout || sec.content.variant || "list"}
                              onChange={(e) =>
                                updateBlockContent(idx, {
                                  ...sec.content,
                                  layout: e.target.value,
                                  variant: e.target.value,
                                })
                              }
                              className="h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs font-semibold"
                            >
                              <option value="list">List ভিউ</option>
                              <option value="grid">Grid কার্ড ভিউ</option>
                            </select>
                          </div>

                          {(sec.content.items || []).map((feat, fIdx) => (
                            <div key={fIdx} className="grid grid-cols-12 gap-2 items-center">
                              <input
                                type="text"
                                placeholder="আইকন"
                                value={feat.icon || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[fIdx] = { ...feat, icon: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-2 h-9 px-2 rounded-lg border border-gray-300 bg-white text-xs text-center"
                              />
                              <input
                                type="text"
                                placeholder="শিরোনাম"
                                value={feat.title || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[fIdx] = { ...feat, title: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-4 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <input
                                type="text"
                                placeholder="বিস্তারিত"
                                value={feat.text || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[fIdx] = { ...feat, text: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-5 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const items = (sec.content.items || []).filter(
                                    (_, i) => i !== fIdx
                                  );
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-1 text-red-500 p-1 justify-self-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                items: [
                                  ...(sec.content.items || []),
                                  { icon: "✓", title: "", text: "" },
                                ],
                              })
                            }
                            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                          >
                            + আরেকটি বৈশিষ্ট্য যোগ করুন
                          </button>
                        </div>
                      )}

                      {/* STEPS ব্লক */}
                      {sec.type === "STEPS" && (
                        <div className="space-y-2.5">
                          <input
                            type="text"
                            placeholder="শিরোনাম (যেমন: ব্যবহারের সহজ ধাপসমূহ)"
                            value={sec.content.title || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, title: e.target.value })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          {(sec.content.items || []).map((st, sIdx) => (
                            <div key={sIdx} className="grid grid-cols-12 gap-2 items-center">
                              <input
                                type="text"
                                value={st.step || String(sIdx + 1)}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[sIdx] = { ...st, step: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-2 h-9 px-2 text-center rounded-lg border border-orange-300 bg-orange-50 text-xs font-bold"
                              />
                              <input
                                type="text"
                                placeholder="ধাপের শিরোনাম"
                                value={st.title || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[sIdx] = { ...st, title: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-4 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <input
                                type="text"
                                placeholder="বিস্তারিত"
                                value={st.text || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[sIdx] = { ...st, text: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-5 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlockContent(idx, {
                                    ...sec.content,
                                    items: (sec.content.items || []).filter((_, i) => i !== sIdx),
                                  })
                                }
                                className="col-span-1 text-red-500 p-1 justify-self-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                items: [
                                  ...(sec.content.items || []),
                                  {
                                    step: String((sec.content.items || []).length + 1),
                                    title: "",
                                    text: "",
                                  },
                                ],
                              })
                            }
                            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                          >
                            + নতুন ধাপ যোগ করুন
                          </button>
                        </div>
                      )}

                      {/* REVIEWS ব্লক */}
                      {sec.type === "REVIEWS" && (
                        <div className="space-y-2">
                          <input
                            type="text"
                            placeholder="রিভিউ সেকশনের শিরোনাম"
                            value={sec.content.title || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, title: e.target.value })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <p className="text-xs text-gray-600">
                            এই সেকশনটি অটোমেটিক প্রোডাক্টের approved কাস্টমার রিভিউগুলো দেখাবে।
                          </p>
                        </div>
                      )}

                      {/* VIDEO ব্লক */}
                      {sec.type === "VIDEO" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="ভিডিও শিরোনাম (ঐচ্ছিক)"
                            value={sec.content.title || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, title: e.target.value })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <input
                            type="url"
                            placeholder="YouTube ভিডিও লিংক দিন..."
                            value={sec.content.youtubeUrl || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                youtubeUrl: e.target.value,
                              })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                        </div>
                      )}

                      {/* FAQ ব্লক */}
                      {sec.type === "FAQ" && (
                        <div className="space-y-2">
                          <input
                            type="text"
                            placeholder="FAQ শিরোনাম"
                            value={sec.content.title || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, title: e.target.value })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          {(sec.content.items || []).map((faq, qIdx) => (
                            <div key={qIdx} className="grid grid-cols-12 gap-2 items-center">
                              <input
                                type="text"
                                placeholder="প্রশ্ন"
                                value={faq.q || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[qIdx] = { ...faq, q: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-5 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <input
                                type="text"
                                placeholder="উত্তর"
                                value={faq.a || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[qIdx] = { ...faq, a: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-6 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const items = (sec.content.items || []).filter(
                                    (_, i) => i !== qIdx
                                  );
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-1 text-red-500 p-1 justify-self-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                items: [...(sec.content.items || []), { q: "", a: "" }],
                              })
                            }
                            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                          >
                            + আরেকটি প্রশ্ন যোগ করুন
                          </button>
                        </div>
                      )}

                      {/* ORDER_FORM ব্লক */}
                      {sec.type === "ORDER_FORM" && (
                        <div className="space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              placeholder="অর্ডার ফর্মের শিরোনাম"
                              value={sec.content.title || ""}
                              onChange={(e) =>
                                updateBlockContent(idx, { ...sec.content, title: e.target.value })
                              }
                              className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                            />
                            <input
                              type="text"
                              placeholder="বাটনের লেখা (অর্ডার কনফার্ম করুন)"
                              value={sec.content.ctaText || ""}
                              onChange={(e) =>
                                updateBlockContent(idx, {
                                  ...sec.content,
                                  ctaText: e.target.value,
                                })
                              }
                              className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                            />
                          </div>
                          <input
                            type="text"
                            placeholder="সাবটাইটেল"
                            value={sec.content.subtitle || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                subtitle: e.target.value,
                              })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                            ফর্মের ID অটোমেটিক <code>#order</code> থাকবে, শিপিং চার্জ অ্যাডমিন সেটিংস থেকে আসবে এবং সরাসরি আপনার COD অর্ডার API-তে পোস্ট হবে।
                          </p>
                        </div>
                      )}

                      {/* CTA_BUTTON ব্লক */}
                      {sec.type === "CTA_BUTTON" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="CTA বাটনের লেখা"
                            value={sec.content.text || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, text: e.target.value })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <input
                            type="text"
                            placeholder="নিচের ছোট লেখা (ঐচ্ছিক)"
                            value={sec.content.subtext || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, subtext: e.target.value })
                            }
                            className="h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                        </div>
                      )}

                      {/* RICH_TEXT ব্লক (Tiptap) */}
                      {sec.type === "RICH_TEXT" && (
                        <TiptapEditor
                          value={sec.content.html || ""}
                          onChange={(html) => updateBlockContent(idx, { ...sec.content, html })}
                        />
                      )}

                      {/* WHY_CHOOSE ব্লক */}
                      {sec.type === "WHY_CHOOSE" && (
                        <div className="space-y-3">
                          <input
                            type="text"
                            placeholder="সেকশনের শিরোনাম"
                            value={sec.content.title || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, title: e.target.value })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          {(sec.content.items || []).map((item, itemIdx) => (
                            <div key={itemIdx} className="grid grid-cols-12 gap-2 items-center">
                              <input
                                type="text"
                                placeholder="আইকন"
                                value={item.icon || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[itemIdx] = { ...item, icon: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-2 h-9 px-2 rounded-lg border border-gray-300 bg-white text-xs text-center"
                              />
                              <input
                                type="text"
                                placeholder="শিরোনাম"
                                value={item.title || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[itemIdx] = { ...item, title: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-4 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <input
                                type="text"
                                placeholder="বিস্তারিত"
                                value={item.text || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[itemIdx] = { ...item, text: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-5 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlockContent(idx, {
                                    ...sec.content,
                                    items: sec.content.items.filter((_, i) => i !== itemIdx),
                                  })
                                }
                                className="col-span-1 text-red-500 p-1 justify-self-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                items: [
                                  ...(sec.content.items || []),
                                  { icon: "✓", title: "", text: "" },
                                ],
                              })
                            }
                            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                          >
                            + আরেকটি কারণ যোগ করুন
                          </button>
                        </div>
                      )}

                      {/* USER_MANUAL ব্লক */}
                      {sec.type === "USER_MANUAL" && (
                        <div className="space-y-3">
                          <input
                            type="text"
                            placeholder="সেকশনের শিরোনাম"
                            value={sec.content.title || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, title: e.target.value })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-gray-300 bg-white text-xs"
                          />
                          <textarea
                            rows={2}
                            placeholder="ব্যবহারবিধির সংক্ষিপ্ত ভূমিকা (ঐচ্ছিক)"
                            value={sec.content.intro || ""}
                            onChange={(e) =>
                              updateBlockContent(idx, { ...sec.content, intro: e.target.value })
                            }
                            className="w-full p-3 rounded-lg border border-gray-300 bg-white text-xs resize-y"
                          />
                          {(sec.content.items || []).map((step, stepIdx) => (
                            <div key={stepIdx} className="grid grid-cols-12 gap-2 items-center">
                              <input
                                type="text"
                                placeholder={`ধাপ ${stepIdx + 1}`}
                                value={step.title || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[stepIdx] = { ...step, title: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-4 h-9 px-2.5 rounded-lg border border-gray-300 bg-white text-xs"
                              />
                              <textarea
                                rows={2}
                                placeholder="কীভাবে করবেন"
                                value={step.text || ""}
                                onChange={(e) => {
                                  const items = [...(sec.content.items || [])];
                                  items[stepIdx] = { ...step, text: e.target.value };
                                  updateBlockContent(idx, { ...sec.content, items });
                                }}
                                className="col-span-6 p-2.5 rounded-lg border border-gray-300 bg-white text-xs resize-y"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateBlockContent(idx, {
                                    ...sec.content,
                                    items: sec.content.items.filter((_, i) => i !== stepIdx),
                                  })
                                }
                                className="col-span-2 text-red-500 p-1 justify-self-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateBlockContent(idx, {
                                ...sec.content,
                                items: [...(sec.content.items || []), { title: "", text: "" }],
                              })
                            }
                            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                          >
                            + ব্যবহারবিধির ধাপ যোগ করুন
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ৫. SEO মেটা (ঐচ্ছিক) */}
      <section className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-3">
        <h2 className="font-bold text-gray-900 text-sm sm:text-base pb-2 border-b border-gray-100">
          ৫. SEO মেটা (ঐচ্ছিক)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="SEO টাইটেল"
            value={form.seoTitle}
            onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
            className="h-10 px-3 rounded-xl border border-gray-300 text-sm"
          />
          <input
            type="text"
            placeholder="SEO ডেসক্রিপশন"
            value={form.seoDesc}
            onChange={(e) => setForm({ ...form, seoDesc: e.target.value })}
            className="h-10 px-3 rounded-xl border border-gray-300 text-sm"
          />
        </div>
      </section>
    </form>
  );
}
