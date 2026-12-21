import { dispatchTracking } from "@/lib/trackingQueue";
import { generateEventId, trackMeta } from "@/lib/fbpixel";

const metaEvents = {
  view_item: "ViewContent",
  add_to_cart: "AddToCart",
  begin_checkout: "InitiateCheckout",
};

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

  const eventId = generateEventId();
  if (metaEvents[event]) {
    trackMeta(metaEvents[event], {
      currency: "BDT",
      value,
      content_type: "product",
      content_ids: items.map((item) => item.item_id),
      contents: items.map(({ item_id, quantity, price }) => ({
        id: item_id, quantity, item_price: price,
      })),
      num_items: items.reduce((sum, item) => sum + item.quantity, 0),
    }, eventId);
  }
  dispatchTracking({
    type: "gtm",
    payload: { event, event_id: eventId, ecommerce: { currency: "BDT", value, items } },
  });
}
