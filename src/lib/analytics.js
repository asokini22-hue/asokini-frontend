import { dispatchTracking } from "@/lib/trackingQueue";

export function trackEcommerce(event, products) {
  if (typeof window === "undefined" || products.length === 0) return;

  const items = products.map((product) => ({
    item_id: product.productId,
    item_name: product.productName ?? product.name,
    ...(product.variantName ? { item_variant: product.variantName } : {}),
    price: Number(product.unitPrice ?? product.price),
    quantity: Number(product.quantity ?? 1),
  }));
  const value = items.reduce((total, item) => total + item.price * item.quantity, 0);

  dispatchTracking({
    type: "gtm",
    payload: { event, ecommerce: { currency: "BDT", value, items } },
  });
}
