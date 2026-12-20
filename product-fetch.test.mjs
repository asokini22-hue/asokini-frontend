import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchProduct } from "./src/services/fetchProduct.mjs";

const product = { name: "Tea bottle" };
for (const [scenario, responses, status] of [
  ["missing product", [404], "missing"],
  ["recovery after timeout and server failure", ["timeout", 503, 200], "found"],
  ["persistent outage", [502, 502, 502], "unavailable"],
  ["empty data", [null, null, null], "unavailable"],
  ["rate limit", [429], "unavailable"],
]) {
  test(scenario, async (t) => {
    t.mock.method(console, "warn", () => {});
    const request = t.mock.method(globalThis, "fetch", async () => {
      const code = responses.shift();
      if (code === "timeout") throw new DOMException("timeout", "TimeoutError");
      return Response.json({ data: code === 200 ? product : null }, { status: code ?? 200 });
    });
    const attempts = responses.length;
    const result = await fetchProduct("https://example.com/products/tea");
    assert.equal(request.mock.callCount(), attempts);
    assert.equal(result.status, status);
    if (status === "found") assert.deepEqual(result.product, product);
  });
}

