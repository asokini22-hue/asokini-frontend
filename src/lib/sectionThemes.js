export const SECTION_THEMES = {
  default: {
    label: "ডিফল্ট সাদা",
    swatch: "#ffffff",
    wrapperClass: "bg-white text-gray-900",
    accent: "#ea580c",
  },
  warm: {
    label: "হালকা কমলা",
    swatch: "#fff7ed",
    wrapperClass: "bg-orange-50/80 text-gray-900",
    accent: "#ea580c",
  },
  emerald: {
    label: "সফট সবুজ",
    swatch: "#ecfdf5",
    wrapperClass: "bg-emerald-50/80 text-gray-900",
    accent: "#059669",
  },
  sky: {
    label: "সফট নীল",
    swatch: "#f0f9ff",
    wrapperClass: "bg-sky-50/80 text-gray-900",
    accent: "#0284c7",
  },
  rose: {
    label: "হালকা গোলাপি",
    swatch: "#fff1f2",
    wrapperClass: "bg-rose-50/80 text-gray-900",
    accent: "#e11d48",
  },
  amber: {
    label: "ক্রিম/হলুদ",
    swatch: "#fffbeb",
    wrapperClass: "bg-amber-50/80 text-gray-900",
    accent: "#d97706",
  },
  dark: {
    label: "প্রিমিয়াম ডার্ক",
    swatch: "#0f172a",
    wrapperClass: "bg-slate-900 text-white",
    accent: "#f97316",
  },
  custom: {
    label: "নিজস্ব রং",
    swatch: "#ffffff",
    wrapperClass: "",
    accent: "#ea580c",
  },
};

export function getSectionStyleProps(content = {}) {
  const themeKey = content?.theme || "default";
  const preset = SECTION_THEMES[themeKey] || SECTION_THEMES.default;

  return {
    className: preset.wrapperClass,
    style: {
      backgroundColor:
        themeKey === "custom" ? content.bgColor || "#ffffff" : preset.swatch,
      color:
        themeKey === "custom"
          ? content.textColor || "#111827"
          : themeKey === "dark"
          ? "#ffffff"
          : "#111827",
      "--section-accent":
        themeKey === "custom"
          ? content.accentColor || "#ea580c"
          : preset.accent,
    },
  };
}