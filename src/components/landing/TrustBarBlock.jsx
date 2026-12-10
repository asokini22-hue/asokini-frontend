import { getSectionStyleProps } from "@/lib/sectionThemes";

export default function TrustBarBlock({ content = {} }) {
  const items = (content.items || [])
    .map((i) => (typeof i === "string" ? i : i?.text))
    .filter(Boolean);
  if (!items.length) return null;
  const theme = getSectionStyleProps(content);

  return (
    <div
      className={`rounded-xl border border-current/10 px-4 py-3 text-center ${theme.className}`}
      style={theme.style}
    >
      <p className="text-xs font-bold leading-relaxed sm:text-sm">
        {items.join(" • ")}
      </p>
    </div>
  );
}