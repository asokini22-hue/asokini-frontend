import { ListChecks } from "lucide-react";
import { getSectionStyleProps } from "@/lib/sectionThemes";

export default function UserManualBlock({ content = {} }) {
  const items = Array.isArray(content.items)
    ? content.items.filter((item) => item?.title || item?.text)
    : [];
  const theme = getSectionStyleProps(content);

  if (items.length === 0) return null;

  return (
    <section
      className={`rounded-2xl border border-current/10 p-5 shadow-xs sm:p-8 ${theme.className}`}
      style={theme.style}
    >
      <div className="mb-6 text-center">
        <ListChecks className="mx-auto mb-2 h-7 w-7 text-orange-600" aria-hidden="true" />
        {content.title && (
          <h3 className="text-xl font-bold sm:text-2xl">
            {content.title}
          </h3>
        )}
        {content.intro && (
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed opacity-80">
            {content.intro}
          </p>
        )}
      </div>

      <ol className="mx-auto grid max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item, index) => (
          <li
            key={`${item.title}-${index}`}
            className="flex items-start gap-3 rounded-xl border border-current/10 bg-white/50 p-4"
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
              style={{ backgroundColor: "var(--section-accent)" }}
            >
              {index + 1}
            </span>
            <div className="min-w-0">
              {item.title && (
                <h4 className="text-sm font-bold text-gray-900">{item.title}</h4>
              )}
              {item.text && (
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-gray-700">
                  {item.text}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
