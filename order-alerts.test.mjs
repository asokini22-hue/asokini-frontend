import { test } from "node:test";
import assert from "node:assert/strict";
import { createOrderTracker, orderAlertUrl } from "./src/lib/orderAlerts.mjs";

const order = (id, seconds = id) => ({
  id: String(id),
  orderNumber: `AS-${id}`,
  createdAt: new Date(seconds * 1000).toISOString(),
});

test("initial load, edits and stale responses do not trigger alerts", () => {
  const track = createOrderTracker();
  assert.deepEqual(track([order(3), order(2)]), []);
  assert.deepEqual(track([{ ...order(3), total: 100 }, order(2)]), []);
  assert.deepEqual(track([order(2), order(1)]), []);
  assert.deepEqual(track([order(3), order(2)]), []);
});

test("first order after an empty day and batches appear once, newest first", () => {
  const track = createOrderTracker();
  assert.deepEqual(track([]), []);
  assert.deepEqual(track([order(1)]), [order(1)]);
  assert.deepEqual(track([order(4), order(3), order(2), order(1)]), [order(4), order(3), order(2)]);
  assert.deepEqual(track([order(4), order(3)]), []);
  assert.deepEqual(track([]), []);
  assert.deepEqual(track([order(5)]), [order(5)]);
});

test("different orders sharing the same creation time are distinguished", () => {
  const track = createOrderTracker();
  track([order(1)]);
  assert.deepEqual(track([order(2, 1), order(1)]), [order(2, 1)]);
  assert.deepEqual(track([order(1), order(2, 1)]), []);
});

test("an alert opens the matching order with an encoded search filter", () => {
  const target = new URL(orderAlertUrl({ id: "abc", orderNumber: "AS #1&2" }), "https://example.org");
  assert.equal(target.pathname, "/admin/orders");
  assert.equal(target.searchParams.get("q"), "AS #1&2");
  assert.equal(target.searchParams.get("open"), "abc");
});
