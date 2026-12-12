import { CheckCircle2 } from "lucide-react";
import { getSectionStyleProps } from "@/lib/sectionThemes";

export default function FeaturesBlock({
  content = {},
  title = "কেন এই পণ্যটি আপনার জন্য সেরা?",
}) {
  const items = Array.isArray(content?.items) ? content.items : [];
  const isList = (content.layout ?? content.variant) === "list";
  const theme = getSectionStyleProps(content);

  if (items.length === 0) return null;

  return (
    <section
      className={`rounded-2xl border border-current/10 p-5 sm:p-8 shadow-xs ${theme.className}`}
      style={theme.style}
    >
      <h3 className="text-xl sm:text-2xl font-bold text-center mb-6">
        {title}
      </h3>

      <div className={`grid grid-cols-1 gap-4 ${isList ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3 p-4 rounded-xl border border-current/10 bg-white/50"
          >
            <div
              className="w-9 h-9 rounded-lg text-white flex items-center justify-center shrink-0 text-base font-bold"
              style={{ backgroundColor: "var(--section-accent)" }}
            >
              {item.icon ? <span>{item.icon}</span> : <CheckCircle2 className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              {item.title && (
                <h4 className="font-bold text-sm sm:text-base mb-1 text-gray-900">
                  {item.title}
                </h4>
              )}
              {item.text && (
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">
                  {item.text}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
