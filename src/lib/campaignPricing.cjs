// Keep this module identical in the storefront and the order service.
// Always start with the saved non-campaign price, even on a second projection.
function campaignProduct(product, now) {
  const campaign = product?.campaign;
  if (!campaign?.enabled || !Array.isArray(campaign.prices)) return product;
  const start = Date.parse(campaign.startAt);
  const end = Date.parse(campaign.endAt);
  if (!(end > start)) return product;
  const active = start <= now && now < end;
  const prices = new Map(campaign.prices.map(entry => [entry.variantId, entry.price]));
  function project(option, variantId, regular) {
    const previous = Object.hasOwn(option, "previousSalePrice") ? option.previousSalePrice : option.salePrice ?? null;
    const offer = prices.get(variantId);
    if (!Number.isInteger(offer) || offer <= 0 || offer >= regular || offer > (previous ?? regular)) return option;
    const restore = now >= end && campaign.afterExpiry === "regular";
    return {
      ...option, previousSalePrice: previous, campaignActive: active,
      salePrice: active ? offer : restore ? null : previous,
    };
  }
  if (!product.variants?.length) return project(product, null, product.basePrice);
  const variants = product.variants.map(v => project(v, v.id, v.price));
  const stocked = variants.filter(v => v.stock > 0 || product.allowPreorder);
  const primary = (stocked.length ? stocked : variants).reduce((a,b) =>
    (b.salePrice ?? b.price) < (a.salePrice ?? a.price) ? b : a);
  return { ...product, variants, basePrice: primary.price, salePrice: primary.salePrice };
}

module.exports = { campaignProduct };
