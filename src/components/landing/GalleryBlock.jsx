import { getSectionStyleProps } from "@/lib/sectionThemes";

export default function GalleryBlock({ content = {} }) {
  const items = (content.items || []).filter((i) => i?.image);
  if (!items.length) return null;
  const theme = getSectionStyleProps(content);

  const cols =
    items.length === 1
      ? "grid-cols-1"
      : items.length === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : "grid-cols-1 sm:grid-cols-3";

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
      <div className={`grid gap-4 ${cols}`}>
        {items.map((item, i) => (
          <figure key={i} className="overflow-hidden rounded-2xl border border-current/10 bg-white/80">
            <img
              src={item.image}
              alt={item.caption || content.title || ""}
              loading="lazy"
              className="h-auto w-full object-cover"
            />
            {item.caption && (
              <figcaption className="p-3 text-center text-base font-bold text-gray-900">
                {item.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}