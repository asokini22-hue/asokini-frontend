import { CircleCheck } from "lucide-react";
import { useLanguage } from "@/components/shared/LanguageProvider";

export default function ProductHighlights({ description }) {
  const { t } = useLanguage();
  const points = (description || "")
    .split(/(?:\r?\n|[•●✅✓✔]|(?<=।)|(?<=[.!?])\s+)+/u)
    .map((line) => line.trim().replace(/^(?:[-*]|[0-9০-৯]+[.)])\s+/, ""))
    .filter((line) => line && !/^(প্রধান বৈশিষ্ট্য|key features)[:ঃ]?$/i.test(line));
  if (!points.length) return null;

  return (
    <section className="mx-auto max-w-2xl space-y-2 text-left">
      <h2 className="font-semibold text-slate-900">{t("প্রধান বৈশিষ্ট্য", "Key features")}</h2>
      <ul className="space-y-2 text-sm leading-relaxed text-slate-700 sm:text-base">
        {points.map((point, index) => (
          <li key={index} className="flex items-start gap-2">
            <CircleCheck aria-hidden="true" className="mt-1 size-4 shrink-0 text-green-600" />
            <span className="wrap-anywhere">{point}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
