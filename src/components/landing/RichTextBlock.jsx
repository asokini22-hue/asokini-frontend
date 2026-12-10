import { sanitizeHtml } from "@/lib/sanitize";
import { getSectionStyleProps } from "@/lib/sectionThemes";

export default function RichTextBlock({ content = {} }) {
  const safeHtml = sanitizeHtml(content?.html);
  const theme = getSectionStyleProps(content);

  if (!safeHtml) return null;

  return (
    <section
      className={`rounded-2xl border border-current/10 p-5 sm:p-8 shadow-xs ${theme.className}`}
      style={theme.style}
    >
      <div
        className="max-w-none space-y-3 text-current text-sm sm:text-base leading-relaxed [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_img]:rounded-xl [&_img]:my-3"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    </section>
  );
}