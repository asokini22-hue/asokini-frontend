const variantOptionValue = (value) => value?.trim().toLowerCase() ?? "";

const measurementUnits = [
  { type: "ml", suffix: "mL", pattern: /^([0-9০-৯]+(?:\.[0-9০-৯]+)?)\s*(?:ml|মিলি|এম\s*এল)$/i },
  { type: "in", suffix: "in", pattern: /^([0-9০-৯]+(?:\.[0-9০-৯]+)?)\s*(?:in(?:ch(?:es)?)?|"|″|ইঞ্চি)$/i },
];
const decimalPattern = /^[0-9]+(?:\.[0-9]+)?$/;

export function readVariantSize(size = "") {
  const value = size?.trim() ?? "";
  for (const { type, pattern } of measurementUnits) {
    const match = value.match(pattern);
    if (match) return { type, value: match[1] };
  }
  return { type: "custom", value };
}

export function formatVariantSize(value, type) {
  if (type === "custom") return value.trim();
  const parsed = readVariantSize(value);
  if (parsed.type !== "custom" && parsed.type !== type) return null;
  const input = parsed.value.replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
  const amount = Number(input);
  if (!decimalPattern.test(input) || !Number.isFinite(amount) || amount <= 0) return null;
  const { suffix } = measurementUnits.find((unit) => unit.type === type);
  return `${amount} ${suffix}`;
}

export function variantOptionKey(field, value) {
  if (field === "size") {
    const size = readVariantSize(value);
    return variantOptionValue(formatVariantSize(size.value, size.type) ?? value);
  }
  return variantOptionValue(value);
}

export function normalizeVariantSizes(variants) {
  const sizes = variants.filter((variant) => variant.size).map((variant) => variant.size);
  const hasCapacity = sizes.some((size) => readVariantSize(size).type === "ml");
  if (!hasCapacity || !sizes.every((size) => formatVariantSize(size, "ml") !== null)) {
    return variants;
  }

  // Older capacity variants may have been saved as bare numbers.
  return variants.map((variant) =>
    variant.size ? { ...variant, size: formatVariantSize(variant.size, "ml") } : variant
  );
}
