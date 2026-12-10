import { getSectionStyleProps } from "@/lib/sectionThemes";

export default function StepsBlock({ content = {} }) {
  const items = (content.items || []).filter((i) => i?.title || i?.image);
  if (!items.length) return null;
  const theme = getSectionStyleProps(content);

  return (
    <section
      className={`space-y-4 rounded-2xl border border-current/10 p-5 sm:p-8 ${theme.className}`}
      style={theme.style}
    >
      {content.title && (
        <h2 className="text-center text-xl font-bold sm:text-2xl">
          {content.title}
        </h2>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {items.map((item, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-current/10 bg-white/80 text-gray-900">
            {item.image && (
              <img
                src={item.image}
                alt={item.title || `ধাপ ${i + 1}`}
                loading="lazy"
                className="h-auto w-full object-cover"
              />
            )}
            <div className="flex items-start gap-3 p-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <div>
                <p className="font-bold">{item.title}</p>
                {item.text && (
                  <p className="mt-1 text-sm text-gray-600">{item.text}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}