import test from "node:test";
import assert from "node:assert/strict";
import { campaignProduct } from "./src/lib/campaignPricing.cjs";
import { campaignState, dhakaInstant, dhakaInput } from "./src/lib/campaignTime.mjs";

const start = dhakaInstant("2026-12-30T12:00");
const end = dhakaInstant("2026-12-31T18:00");
const campaign = {
  name: "Winter Flash Sale", enabled: true, showCountdown: true,
  startAt: new Date(start).toISOString(), endAt: new Date(end).toISOString(),
  prices: [{ variantId: null, price: 990 }], afterExpiry: "regular",
};
const product = { basePrice: 1750, salePrice: 1290, campaign };

test("Dhaka schedule works across browser time zones and includes only the start boundary", () => {
  assert.equal(new Date(start).toISOString(), "2026-12-30T06:00:00.000Z");
  assert.equal(dhakaInput(end), "2026-12-31T18:00");
  assert.equal(campaignState(campaign, start - 1), "scheduled");
  assert.equal(campaignState(campaign, start), "active");
  assert.equal(campaignState(campaign, end), "expired");
  assert.equal(campaignProduct(product, start - 1).salePrice, 1290);
  const active = campaignProduct(product, start);
  assert.equal(active.salePrice, 990);
  assert.equal(campaignProduct(active, end - 1).campaignActive, true);
  assert.equal(campaignProduct(active, end).salePrice, null);
  assert.equal(campaignProduct(active, end).campaignActive, false);
  assert.equal(product.salePrice, 1290);
});

test("disabled campaigns are inert and hiding the countdown does not change pricing", () => {
  const off = { ...product, campaign: { ...campaign, enabled: false } };
  assert.equal(campaignProduct(off, start), off);
  const active = campaignProduct({ ...product, campaign: { ...campaign, showCountdown: false, afterExpiry: "previous" } }, start);
  assert.equal(active.salePrice, 990);
  assert.equal(campaignProduct(active, end).salePrice, 1290);
  assert.equal(campaignProduct({ ...product, salePrice: 900 }, start).salePrice, 900);
});

test("only included variants receive a discount and the listing price follows availability", () => {
  const variants = [{ id: "small", price: 1190, stock: 1 }, { id: "large", price: 1750, stock: 2 }];
  const source = { variants, campaign: { ...campaign, prices: [{ variantId: "large", price: 990 }] } };
  const active = campaignProduct(source, start);
  assert.equal(active.variants[0], variants[0]);
  assert.equal(active.variants[1].salePrice, 990);
  assert.equal(active.salePrice, 990);
  assert.equal(campaignProduct(active, end).basePrice, 1190);
  variants[1].stock = 0;
  assert.equal(campaignProduct(source, start).basePrice, 1190);
});
