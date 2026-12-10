export const createSectionId = (prefix = "sec") =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// নতুন সেকশন যোগ করার ডিফল্ট ডেটা
export const SECTION_DEFAULTS = {
  trust_bar: () => ({
    id: createSectionId("trust"),
    type: "trust_bar",
    visible: true,
    data: {
      items: [
        { icon: "truck", text: "সারা দেশে দ্রুত হোম ডেলিভারি" },
        { icon: "banknote", text: "১০০% ক্যাশ অন ডেলিভারি" },
        { icon: "shield", text: "পণ্য দেখে পেমেন্টের সুবিধা" },
        { icon: "refresh", text: "সহজ রিটার্ন গ্যারান্টি" },
      ],
    },
  }),

  hero: () => ({
    id: createSectionId("hero"),
    type: "hero",
    visible: true,
    data: {
      badge: "সীমিত সময়ের স্পেশাল অফার",
      title: "",
      subtitle: "",
      buttonText: "এখনই অর্ডার করুন",
      images: [], // ৩-৪টি Cloudinary ইমেজ URL
    },
  }),

  gallery: (variant = "product") => ({
    id: createSectionId("gallery"),
    type: "gallery",
    visible: true,
    data: {
      variant, // "product" | "use_cases"
      title:
        variant === "use_cases"
          ? "কোথায় ও কীভাবে ব্যবহার করবেন"
          : "পণ্যের আসল ছবি দেখুন",
      subtitle: "",
      images: [], // [{ url, caption }]
    },
  }),

  compare: () => ({
    id: createSectionId("compare"),
    type: "compare",
    visible: true,
    data: {
      title: "আমাদের পণ্য বনাম সাধারণ পণ্য",
      leftTitle: "আমাদের আসল পণ্য",
      rightTitle: "বাজারের সাধারণ পণ্য",
      rows: [
        { left: "১০০% অরিজিনাল ও ল্যাব টেস্টেড", right: "নিম্নমানের ও ভেজাল মিশ্রিত" },
        { left: "পণ্য হাতে পেয়ে যাচাই করে পেমেন্ট", right: "কোনো গ্যারান্টি নেই" },
      ],
    },
  }),

  offer: () => ({
    id: createSectionId("offer"),
    type: "offer",
    visible: true,
    data: {
      title: "আজকের স্পেশাল ডিসকাউন্ট অফার!",
      subtitle: "অফারটি শেষ হওয়ার আগেই অর্ডার কনফার্ম করুন",
      highlightText: "অগ্রিম ১ টাকাও দিতে হবে না",
      buttonText: "অফারটি লুফে নিন",
      showCountdown: true,
    },
  }),

  features: (layout = "list") => ({
    id: createSectionId("features"),
    type: "features",
    visible: true,
    data: {
      layout, // "list" | "grid"
      title: layout === "grid" ? "কেন এটি সবার সেরা?" : "পণ্যের মূল বৈশিষ্ট্যসমূহ",
      items: [
        { title: "প্রিমিয়াম কোয়ালিটি", description: "দীর্ঘস্থায়ী ও নিরাপদ ব্যবহার।" },
        { title: "সহজ ব্যবহারবিধি", description: "যেকোনো বয়সের মানুষ সহজেই ব্যবহার করতে পারবেন।" },
      ],
    },
  }),

  steps: () => ({
    id: createSectionId("steps"),
    type: "steps",
    visible: true,
    data: {
      title: "ব্যবহারের সহজ ধাপসমূহ",
      items: [
        { step: "১", title: "প্রথম ধাপ", description: "প্যাকেট খুলে পরিমাণমতো নিন।" },
        { step: "২", title: "দ্বিতীয় ধাপ", description: "নির্দেশনা অনুযায়ী ব্যবহার করুন।" },
        { step: "৩", title: "তৃতীয় ধাপ", description: "নিয়মিত ব্যবহারে সেরা ফলাফল পান।" },
      ],
    },
  }),

  reviews: () => ({
    id: createSectionId("reviews"),
    type: "reviews",
    visible: true,
    data: {
      title: "আমাদের সম্মানিত ক্রেতাদের মতামত",
      autoFetch: true,
    },
  }),

  video: () => ({
    id: createSectionId("video"),
    type: "video",
    visible: true,
    data: {
      title: "ভিডিওতে সরাসরি দেখুন",
      youtubeUrl: "",
    },
  }),

  faq: () => ({
    id: createSectionId("faq"),
    type: "faq",
    visible: true,
    data: {
      title: "সাধারণ কিছু প্রশ্ন ও উত্তর",
      items: [
        {
          question: "অর্ডার করতে কি অগ্রিম টাকা দিতে হবে?",
          answer: "না, কোনো অগ্রিম টাকা লাগবে না। পণ্য হাতে পেয়ে দেখে তারপর টাকা পরিশোধ করবেন।",
        },
        {
          question: "ডেলিভারি পেতে কতদিন সময় লাগবে?",
          answer: "ঢাকার ভিতরে ১-২ দিন এবং ঢাকার বাইরে সারা বাংলাদেশে ২-৪ দিনের মধ্যে ডেলিভারি পাবেন।",
        },
      ],
    },
  }),

  cta_button: () => ({
    id: createSectionId("cta"),
    type: "cta_button",
    visible: true,
    data: {
      text: "এখনই ক্যাশ অন ডেলিভারিতে অর্ডার করুন",
      subtext: "স্টক সীমিত — আজই কনফার্ম করুন",
    },
  }),

  order_form: () => ({
    id: createSectionId("order"),
    type: "order_form",
    visible: true,
    data: {
      title: "অর্ডার করতে নিচের ফর্মটি পূরণ করুন",
      subtitle: "কোনো অগ্রিম পেমেন্ট নেই — পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন",
      buttonText: "অর্ডার কনফার্ম করুন",
    },
  }),
};

// ১-ক্লিক পূর্ণাঙ্গ lp.asokini.com ফ্লো Preset
export function buildFullLandingPreset(productName = "") {
  const hero = SECTION_DEFAULTS.hero();
  if (productName) hero.data.title = productName;

  return [
    SECTION_DEFAULTS.trust_bar(),
    hero,
    SECTION_DEFAULTS.gallery("product"),
    SECTION_DEFAULTS.compare(),
    SECTION_DEFAULTS.offer(),
    SECTION_DEFAULTS.features("list"),
    SECTION_DEFAULTS.features("grid"),
    SECTION_DEFAULTS.steps(),
    SECTION_DEFAULTS.gallery("use_cases"),
    SECTION_DEFAULTS.reviews(),
    SECTION_DEFAULTS.video(),
    SECTION_DEFAULTS.faq(),
    SECTION_DEFAULTS.order_form(),
  ];
}