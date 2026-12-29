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
  if (type === "weight") {
    const text = value.trim();
    if (!text) return null;
    return /^[0-9০-৯]+(\.[0-9০-৯]+)?$/.test(text) ? text + " g" : text;
  }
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

export function buildVariantRows(groups, existing) {
  const key = (row) => row.kind === "package"
    ? JSON.stringify(["package", variantOptionKey("name", row.name)])
    : JSON.stringify(["options", variantOptionKey("color", row.color),
        variantOptionKey("size", formatVariantSize(row.size, row.measurement) ?? row.size)]);
  const used = new Set(existing.map(key));
  let rows = [{ kind: "options", name: "", size: "", color: "", measurement: "custom" }];
  for (const { type, values } of groups) {
    if (!values.length) return [];
    const choices = new Map();
    for (const value of values) {
      const text = value.trim();
      if (!text) return [];
      let fields;
      if (type === "package") fields = { kind: "package", name: text };
      else if (type === "color") fields = { color: text };
      else if (type === "ml" || type === "in") {
        const size = formatVariantSize(text, type);
        if (!size) return null;
        fields = { size: readVariantSize(size).value, measurement: type };
      } else {
        const size = type === "weight" && /^[0-9০-৯]+(\.[0-9০-৯]+)?$/.test(text) ? text + " g" : text;
        fields = { size };
      }
      choices.set(JSON.stringify(fields).toLowerCase(), fields);
    }
    if (choices.size * rows.length > 200) return null;
    rows = rows.flatMap((row) => Array.from(choices.values(), (fields) => ({ ...row, ...fields })));
  }
  return groups.length ? rows.filter((row) => {
    const signature = key(row);
    if (used.has(signature)) return false;
    used.add(signature);
    return true;
  }) : [];
}
