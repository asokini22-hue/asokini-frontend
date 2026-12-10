"use client";

import { useLanguage } from "@/components/shared/LanguageProvider";
import { matchesVariantOptions, readVariantSize, variantOptionKey } from "@/lib/productVariants";
import { formatPrice, toBanglaDigits } from "@/lib/utils";

function VariantButton({ active, detail, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 sm:text-sm ${
        active
          ? "border-orange-500 bg-orange-50 text-orange-700"
          : "border-gray-300 bg-white text-gray-700 hover:border-orange-400"
      }`}
    >
      {children}
      {detail && (
        <span className="ml-2 text-[11px] font-medium text-gray-600">{detail}</span>
      )}
    </button>
  );
}

export default function ProductVariantPicker({ variants, selected, selection, onSelect, allowPreorder }) {
  const { t, language } = useLanguage();
  const options = variants.filter((variant) => variant.color || variant.size);
  const packages = variants.filter((variant) => !variant.color && !variant.size);
  const selectedOptions = selection ?? (selected?.color || selected?.size ? selected : null);
  const isAvailable = (variant) => allowPreorder || variant.stock > 0;
  const outOfStockLabel = t("স্টক নেই", "Out of stock");
  const unavailableLabel = t("কম্বিনেশন নেই", "Combination unavailable");
  const sizeTypes = new Set(options.filter((variant) => variant.size).map((variant) => readVariantSize(variant.size).type));
  let sizeLabel = t("সাইজ", "Size");
  if (sizeTypes.size === 1 && sizeTypes.has("ml")) sizeLabel = t("ধারণক্ষমতা", "Capacity");
  if (sizeTypes.size === 1 && sizeTypes.has("in")) sizeLabel = t("মাপ", "Dimensions");

  if (!variants.length) return null;

  return (
    <div className="space-y-3">
      {[
        { field: "color", label: t("রং", "Color"), defaultLabel: t("ডিফল্ট রং", "Default color") },
        { field: "size", label: sizeLabel, defaultLabel: t("ডিফল্ট", "Default") },
      ].map(({ field, label, defaultLabel }) => {
        const values = new Map(options.map((variant) => [variantOptionKey(field, variant[field]), variant[field]?.trim()]));
        if (![...values.keys()].some(Boolean)) return null;

        const selectedValue = variantOptionKey(field, selectedOptions?.[field]);
        const otherField = field === "color" ? "size" : "color";

        return (
          <fieldset key={field}>
            <legend className="mb-2 text-sm font-semibold text-gray-800">{label}</legend>
            <div className="flex flex-wrap gap-2">
              {[...values].map(([value, name]) => {
                const candidates = options.filter((variant) => variantOptionKey(field, variant[field]) === value);
                const basis = selectedOptions ?? candidates.find(isAvailable) ?? candidates[0];
                const nextSelection = { [field]: value, [otherField]: variantOptionKey(otherField, basis[otherField]) };
                const match = options.find((variant) => matchesVariantOptions(variant, nextSelection));
                let detail = unavailableLabel;
                if (match) {
                  detail = !isAvailable(match)
                    ? outOfStockLabel
                    : field === "size" ? formatPrice(match.salePrice ?? match.price, language) : null;
                }

                return (
                  <VariantButton
                    key={value}
                    active={Boolean(selectedOptions) && value === selectedValue}
                    detail={detail}
                    onClick={() => onSelect({ options: nextSelection })}
                  >
                    {field === "size" && name ? formatSizeLabel(name, language, t) : name || defaultLabel}
                  </VariantButton>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      {packages.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-gray-800">
            {t("প্যাকেজ / ভ্যারিয়েন্ট", "Package / variant")}
          </legend>
          <div className="flex flex-wrap gap-2">
            {packages.map((variant) => (
              <VariantButton
                key={variant.id}
                active={variant.id === selected?.id}
                detail={isAvailable(variant) ? null : outOfStockLabel}
                onClick={() => onSelect({ variantId: variant.id })}
              >
                {variant.name}
              </VariantButton>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

function formatSizeLabel(size, language, t) {
  const { type, value } = readVariantSize(size);
  if (type === "custom") return /^[a-z]{1,4}$/i.test(value) ? value.toUpperCase() : value;

  const number = language === "bn" ? toBanglaDigits(value) : value;
  return `${number} ${type === "ml" ? t("মিলি", "mL") : t("ইঞ্চি", "in")}`;
}
