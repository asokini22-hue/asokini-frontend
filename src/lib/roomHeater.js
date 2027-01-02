export const ROOM_HEATER_SLUG = "mini-room-heater-portable-desktop-heating-fan-multicolor";
export const MINI_HEATER = "Mini Room Heater";
export const HEATER_1200 = "1200W Room Heater";

export function heaterPreset(product) {
  return [
    { name: MINI_HEATER, price: product.basePrice, salePrice: product.salePrice, stock: product.stock },
    { name: HEATER_1200, price: 1250, salePrice: null, stock: 300 },
  ];
}

export function heaterModels(product) {
  if (product.variants?.length) {
    // The API doesn't guarantee variant order. Keep the original model first.
    return [...product.variants].sort((a, b) => Number(b.name === MINI_HEATER) - Number(a.name === MINI_HEATER));
  }

  // Only the original product can be ordered until the admin saves the two variants.
  const [mini, heater] = heaterPreset(product);
  return [
    { ...mini, campaignActive: product.campaignActive },
    { ...heater, stock: 0, previewOnly: true },
  ];
}
