import {
  ArrowRight,
  BadgePercent,
  CheckCircle2,
  Clock3,
  Sparkles,
} from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { getSectionStyleProps } from "@/lib/sectionThemes";

const hasValue = (value) =>
  value !== undefined && value !== null && String(value).trim() !== "";

export default function SpecialOfferBlock({ content = {} }) {
  const original = Number(content.originalPrice);
  const offer = Number(content.offerPrice);
  const hasOriginalPrice = hasValue(content.originalPrice) && original > 0;
  const hasOfferPrice = hasValue(content.offerPrice) && offer > 0;

  // সাশ্রয় auto হিসাব (admin চাইলে savingsText দিয়ে override করতে পারবে)
  const savings =
    hasOriginalPrice && hasOfferPrice && original > offer ? original - offer : 0;

  const badges = (Array.isArray(content.badges) ? content.badges : [])
    .map((b) => (typeof b === "string" ? b : b?.text))
    .filter(hasValue);
  const theme = getSectionStyleProps(content);

  const hasOffer =
    hasValue(content.title) ||
    hasValue(content.subtitle) ||
    hasOriginalPrice ||
    hasOfferPrice ||
    hasValue(content.validUntil);

  if (!hasOffer) return null;

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border border-current/10 p-5 shadow-xs sm:p-8 ${theme.className}`}
      style={theme.style}
    >
      <div className="absolute -right-10 -top-10 text-orange-100">
        <Sparkles className="h-40 w-40" aria-hidden="true" />
      </div>

      <div className="relative mx-auto max-w-3xl text-center">
        {hasValue(content.badge) && (
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700">
            <BadgePercent className="h-4 w-4" aria-hidden="true" />
            {content.badge}
          </span>
        )}

        {hasValue(content.title) && (
          <h3 className="text-2xl font-extrabold sm:text-3xl">
            {content.title}
          </h3>
        )}

        {hasValue(content.subtitle) && (
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed opacity-80 sm:text-base">
            {content.subtitle}
          </p>
        )}

        {/* নোট: "স্টক সীমিত, তাই আজই অর্ডার নিশ্চিত করুন" */}
        {hasValue(content.note) && (
          <p
            className="mt-2 text-sm font-semibold"
            style={{ color: "var(--section-accent)" }}
          >
            {content.note}
          </p>
        )}

        {(hasOriginalPrice || hasOfferPrice) && (
          <div className="mt-5 space-y-1">
            {hasOriginalPrice && (
              <p className="text-base opacity-70">
                রেগুলার প্রাইস:{" "}
                <span className="line-through">{formatPrice(original)}</span>
              </p>
            )}
            {hasOfferPrice && (
              <p className="text-4xl font-extrabold text-orange-600 sm:text-5xl">
                {formatPrice(offer)}
              </p>
            )}
            {(hasValue(content.savingsText) || savings > 0) && (
              <p className="inline-block rounded-full bg-green-100 px-3 py-1 text-sm font-bold text-green-700">
                {hasValue(content.savingsText)
                  ? content.savingsText
                  : `আপনার সাশ্রয় ${formatPrice(savings)}`}
              </p>
            )}
          </div>
        )}

        {hasValue(content.validUntil) && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold opacity-80">
            <Clock3 className="h-4 w-4 text-orange-600" aria-hidden="true" />
            {content.validUntil}
          </p>
        )}

        {/* ট্রাস্ট ব্যাজ: পণ্য হাতে পেয়ে মূল্য পরিশোধ / ৬ মাসের ওয়ারেন্টি / ... */}
        {badges.length > 0 && (
          <ul className="mx-auto mt-6 grid max-w-xl gap-2 text-left sm:grid-cols-1">
            {badges.map((text, i) => (
              <li
                key={i}
                className="flex items-center gap-2 rounded-lg bg-white/70 px-3 py-2 text-sm font-semibold text-gray-800"
              >
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-green-600"
                  aria-hidden="true"
                />
                {text}
              </li>
            ))}
          </ul>
        )}

        {hasValue(content.ctaText) && (
          <a
            href="#landing-order-form"
            style={{ backgroundColor: "var(--section-accent)" }}
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
          >
            <span>{content.ctaText}</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        )}
      </div>
    </section>
  );
}