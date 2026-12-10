import { Check, Minus } from "lucide-react";
import { getSectionStyleProps } from "@/lib/sectionThemes";

export default function CompareBlock({ content = {} }) {
  const items = Array.isArray(content.items)
    ? content.items.filter((item) => item?.label || item?.ours || item?.others)
    : [];

  if (items.length === 0) return null;
  const theme = getSectionStyleProps(content);

  return (
    <section
      className={`rounded-2xl border border-current/10 p-5 shadow-xs sm:p-8 ${theme.className}`}
      style={theme.style}
    >
      {content.title && (
        <h3 className="mb-6 text-center text-xl font-bold sm:text-2xl">
          {content.title}
        </h3>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              <th className="rounded-tl-xl bg-gray-50 px-4 py-3 font-semibold text-gray-700">
                বৈশিষ্ট্য
              </th>
              <th
                className="px-4 py-3 font-bold text-white"
                style={{ backgroundColor: "var(--section-accent)" }}
              >
                {content.ourLabel || "আমাদের পণ্য"}
              </th>
              <th className="rounded-tr-xl bg-gray-50 px-4 py-3 font-semibold text-gray-700">
                {content.otherLabel || "অন্যান্য পণ্য"}
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={`${item.label}-${index}`}>
                <th className="border-b border-gray-100 px-4 py-3 font-medium text-gray-800">
                  {item.label}
                </th>
                <td className="border-b border-gray-100 bg-orange-50/50 px-4 py-3 text-gray-800">
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    {item.ours || "—"}
                  </span>
                </td>
                <td className="border-b border-gray-100 px-4 py-3 text-gray-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Minus className="h-4 w-4 shrink-0 text-gray-400" aria-hidden="true" />
                    {item.others || "—"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
