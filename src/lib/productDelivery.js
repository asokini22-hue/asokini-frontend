export const FREE_DELIVERY_TAG = "free-delivery";

export function hasFreeDelivery(product) {
  return Array.isArray(product?.tags) && product.tags.includes(FREE_DELIVERY_TAG);
}
