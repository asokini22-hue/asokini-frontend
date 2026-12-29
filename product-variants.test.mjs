import { test } from "node:test";
import assert from "node:assert/strict";
import { buildVariantRows, formatVariantSize } from "./src/lib/productVariants.js";

const colors = { type: "color", values: ["Green", "Pink", "Black", "green"] };
const capacity = { type: "ml", values: ["350", "৫০০ মিলি", "500 ml"] };

test("individual weight rows and generated weights share one saved value", () => {
  assert.equal(formatVariantSize("250", "weight"), "250 g");
  assert.equal(formatVariantSize("1 kg", "weight"), "1 kg");
  assert.equal(formatVariantSize("", "weight"), null);
  const saved = { kind: "options", color: "", size: "250", measurement: "weight" };
  assert.deepEqual(buildVariantRows([{ type: "weight", values: ["250 g"] }], [saved]), []);
});

test("three colors and two capacities produce six distinct rows", () => {
  const rows = buildVariantRows([colors, capacity], []);
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.map((v) => formatVariantSize(v.size, v.measurement)),
    Array(3).fill(["350 mL", "500 mL"]).flat());
  const saved = { ...rows[0], id: "old", price: 680, stock: 4 };
  assert.deepEqual(buildVariantRows([colors, capacity], [saved]), rows.slice(1));
  assert.equal(saved.price, 680);
  assert.equal(saved.stock, 4);
  assert.deepEqual(buildVariantRows([capacity, colors], rows), []);
});

test("one option, custom sizes, weights and packages work independently", () => {
  assert.equal(buildVariantRows([colors], []).length, 3);
  assert.equal(buildVariantRows([colors, { type: "size", values: ["S", "XL"] }], []).length, 6);
  assert.deepEqual(buildVariantRows([{ type: "weight", values: ["250", "1 kg"] }], [])
    .map((v) => v.size), ["250 g", "1 kg"]);
  const pack = { type: "package", values: ["Single", "Combo"] };
  const rows = buildVariantRows([pack], [{ kind: "package", name: "single" }]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, "Combo");
  assert.equal(rows[0].kind, "package");
});

test("invalid measurements or missing values cannot generate partial rows", () => {
  assert.equal(buildVariantRows([{ type: "ml", values: ["500", "8 in"] }], []), null);
  assert.deepEqual(buildVariantRows([colors, { type: "size", values: [] }], []), []);
  assert.deepEqual(buildVariantRows([], []), []);
});
