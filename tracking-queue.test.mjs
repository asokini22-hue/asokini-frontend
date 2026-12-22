import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GTM_ID, dispatchTracking, flushFailedEvents, getFailedEventCount, setQueuePixels,
} from "./src/lib/trackingQueue.js";

function setup(t) {
  const storage = new Map();
  const calls = [];
  const fbq = (...args) => calls.push(args);
  fbq.callMethod = () => {};
  const dataLayer = [];
  globalThis.window = {
    navigator: { onLine: true },
    location: { pathname: "/checkout" },
    localStorage: {
      getItem: key => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
    google_tag_manager: { [GTM_ID]: {} },
    fbq, dataLayer, setTimeout: () => {},
  };
  t.after(() => { delete globalThis.window; });
  setQueuePixels(new Set(["1", "2"]));
  return { calls, dataLayer, fbq };
}

const purchase = {
  type: "meta", eventName: "Purchase", eventId: "server-id",
  details: { order_id: "TEST-1", value: 920, currency: "BDT" },
};

test("only the matching success page releases the checkout payload, once per pixel", t => {
  const { calls, dataLayer } = setup(t);
  for (const pixelId of ["1", "2"]) dispatchTracking({ ...purchase, pixelId });
  dispatchTracking({
    type: "gtm",
    payload: { event: "purchase", event_id: purchase.eventId, ecommerce: { transaction_id: "TEST-1" } },
  });
  flushFailedEvents();
  window.location.pathname = "/order-success";
  flushFailedEvents("OTHER");
  assert.equal(calls.length, 0);
  assert.equal(dataLayer.length, 0);
  window.location.search = "?orderNumber=TEST-1&total=1";
  flushFailedEvents("TEST-1");
  flushFailedEvents("TEST-1");
  assert.deepEqual(calls, ["1", "2"].map(id =>
    ["trackSingle", id, "Purchase", purchase.details, { eventID: "server-id" }]
  ));
  assert.equal(dataLayer.filter(e => e.event === "purchase").length, 1);
  assert.equal(getFailedEventCount(), 0);
});

test("late settings and SDK load preserve the purchase after navigation", t => {
  const { calls, fbq } = setup(t);
  setQueuePixels(new Set(), false);
  dispatchTracking({ ...purchase, pendingPixels: true });
  flushFailedEvents("TEST-1");
  setQueuePixels(new Set(["1", "2"]));
  delete fbq.callMethod;
  flushFailedEvents();
  assert.equal(getFailedEventCount(), 2);
  fbq.callMethod = () => {};
  flushFailedEvents();
  assert.equal(calls.length, 2);
  assert.equal(getFailedEventCount(), 0);
});

test("interrupted navigation falls back to the original purchase without a replay", t => {
  const { calls } = setup(t);
  const start = Date.now();
  t.mock.method(Date, "now", () => start);
  dispatchTracking({ ...purchase, pixelId: "1" });
  Date.now.mock.mockImplementation(() => start + 11_000);
  flushFailedEvents();
  assert.equal(calls.length, 1);
  flushFailedEvents("TEST-1");
  assert.equal(calls.length, 1);
});
