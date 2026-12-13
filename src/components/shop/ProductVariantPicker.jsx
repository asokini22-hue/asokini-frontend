"use client";

import { useLanguage } from "@/components/shared/LanguageProvider";
import { readVariantSize, variantOptionKey } from "@/lib/productVariants";
import { toBanglaDigits } from "@/lib/utils";

const colorSwatches = {
  green: { name: "Green", className: "bg-green-600" },
  silver: { name: "Silver", className: "bg-gray-300" },
  pink: { name: "Pink", className: "bg-pink-400" },
  black: { name: "Black", className: "bg-gray-950" },
};

function VariantButton({ active, swatch, outOfStock, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      title={outOfStock || undefined}
      onClick={onClick}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${
        active
          ? "border-orange-500 bg-orange-50 text-orange-700"
          : "border-gray-300 bg-white text-gray-700 hover:border-orange-400"
      }`}
    >
      {swatch && (
        <span aria-hidden="true" className={`size-3 shrink-0 rounded-full border border-black/10 ${swatch}`} />
      )}
      <span className={outOfStock ? "line-through" : undefined}>{children}</span>
      {outOfStock && <span className="sr-only">{outOfStock}</span>}
    </button>
  );
}

export default function ProductVariantPicker({ variants, selected, onSelect, allowPreorder }) {
  const { t, language } = useLanguage();
  const options = variants.filter((variant) => variant.color || variant.size);
  const packages = variants.filter((variant) => !variant.color && !variant.size);
  const selectedOptions = selected?.color || selected?.size ? selected : null;
  const isAvailable = (variant) => allowPreorder || variant.stock > 0;
  const outOfStockLabel = t("স্টক নেই", "Out of stock");
  const sizeTypes = new Set(options.filter((variant) => variant.size).map((variant) => readVariantSize(variant.size).type));
  let sizeLabel = t("সাইজ", "Size");
  if (sizeTypes.size === 1 && sizeTypes.has("ml")) sizeLabel = t("ধারণক্ষমতা", "Capacity");
  if (sizeTypes.size === 1 && sizeTypes.has("in")) sizeLabel = t("মাপ", "Dimensions");

  if (!variants.length) return null;

  return (
    <div className="space-y-2">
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
            <legend className="mb-1 text-xs font-semibold text-gray-800">{label}</legend>
            <div className="flex flex-wrap gap-1.5">
              {[...values].map(([value, name]) => {
                const candidates = options.filter((variant) => variantOptionKey(field, variant[field]) === value);
                const otherValue = variantOptionKey(otherField, selectedOptions?.[otherField]);
                const matching = selectedOptions
                  ? candidates.filter((variant) => variantOptionKey(otherField, variant[otherField]) === otherValue)
                  : [];
                const active = Boolean(selectedOptions) && value === selectedValue;
                const variant = active
                  ? selectedOptions
                  : matching.find(isAvailable) ?? matching[0] ?? candidates.find(isAvailable) ?? candidates[0];
                const swatch = field === "color" && Object.hasOwn(colorSwatches, value) ? colorSwatches[value] : null;

                return (
                  <VariantButton
                    key={value}
                    active={active}
                    swatch={swatch?.className}
                    outOfStock={isAvailable(variant) ? null : outOfStockLabel}
                    onClick={() => onSelect(variant.id)}
                  >
                    {field === "size" && name ? formatSizeLabel(name, language, t) : swatch?.name || name || defaultLabel}
                  </VariantButton>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      {packages.length > 0 && (
        <fieldset>
          <legend className="mb-1 text-xs font-semibold text-gray-800">
            {t("প্যাকেজ / ভ্যারিয়েন্ট", "Package / variant")}
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {packages.map((variant) => (
              <VariantButton
                key={variant.id}
                active={variant.id === selected?.id}
                outOfStock={isAvailable(variant) ? null : outOfStockLabel}
                onClick={() => onSelect(variant.id)}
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
