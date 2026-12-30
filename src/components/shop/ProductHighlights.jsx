import { useId, useState } from "react";
import { ChevronDown, CircleCheck } from "lucide-react";
import { useLanguage } from "@/components/shared/LanguageProvider";

function FeatureText({ text }) {
  const parts = text.match(/^([^:ঃ\t]{1,42}?)((?:[:ঃ](?!\/\/)|\t+|\s+–\s+|-(?=\d+\s*pcs)).+)$/iu);
  if (!parts) return text;
  return <><strong className="font-bold text-slate-900">{parts[1]}</strong>{parts[2].replace(/^\t+/, " — ")}</>;
}

export default function ProductHighlights({ description, underGallery = false }) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const points = (description || "")
    .split(/(?:\r?\n|[•●✅✓✔]\uFE0F?)+/u)
    .map((line) => line.trim().replace(/^(?:[-*]|[0-9০-৯]+[.)])\s+/, ""))
    .filter((line) => line && !/^(প্রধান বৈশিষ্ট্য|পণ্যের বিবরণ|key features|product description)\s*[:ঃ]?$/i.test(line))
    .flatMap((line) => line.split(/(?<=।)\s*|(?<=[.!?])\s+/u));
  if (!points.length) return null;

  // Keep long paragraphs available without burying the short specifications.
  const specs = points.flatMap((point, i) => point.length <= 120 ? [i] : []);
  const preview = specs.length >= 3 ? specs.slice(0, 6) : points.slice(0, 4).map((_, i) => i);
  const hasMore = preview.length < points.length;
  const title = t("প্রধান বৈশিষ্ট্য", "Key features");
  const collapsible = underGallery && (points.length > 1 || points[0].length > 120);
  function rowVisibility(index) {
    if (!underGallery || expanded || index === preview[0]) return "flex";
    return preview.includes(index) ? "hidden lg:flex" : "hidden";
  }

  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-linear-to-b from-slate-50/80 to-white px-4 text-left shadow-xs">
      <div className="flex min-h-12 items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-950 sm:text-lg">
          <span className="h-5 w-1 rounded-full bg-orange-500" />
          {title}
        </h2>
        {collapsible && (
          <button
            type="button"
            aria-controls={listId}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            className={`flex min-h-11 shrink-0 items-center gap-1 rounded-lg text-sm font-bold text-orange-700 hover:text-orange-900 ${hasMore ? "" : "lg:hidden"}`}
          >
            {expanded ? t("কম দেখুন", "Show less") : t("সব দেখুন", "View all")}
            <ChevronDown aria-hidden="true" className={`size-4 ${expanded ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
      <ul id={listId} className="border-t border-slate-200/80 pb-1 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
        {points.map((point, index) => (
          <li key={index} className={`items-start gap-2.5 border-b border-slate-200/80 py-2.5 last:border-0 ${rowVisibility(index)}`}>
            <CircleCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-emerald-600" />
            <span className={`wrap-anywhere ${collapsible && !expanded ? "line-clamp-2 lg:line-clamp-none" : ""}`}><FeatureText text={point} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
