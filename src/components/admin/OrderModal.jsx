"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import {
  Check, Loader2, Minus, PencilLine, Plus, ShoppingBag, StickyNote, Trash2, UserRound, X,
} from "lucide-react";
import { createAdminOrder, editAdminOrder, getAdminProduct } from "@/services/admin.service";
import { manualOrderSources } from "@/lib/orderSources";
import { BD_DISTRICTS } from "@/lib/districts";
import { useCampaignTime } from "@/hooks/useCampaign";
import { campaignProduct } from "@/lib/campaignPricing.cjs";
import { hasFreeDelivery } from "@/lib/productDelivery";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { formatDeliveryCharge, formatPrice } from "@/lib/utils";
import OrderProductPicker from "./OrderProductPicker";

const input = "mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 shadow-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const step = "grid size-9 place-items-center rounded-lg text-blue-700 hover:bg-blue-100 disabled:text-slate-300";
const productKey = (id) => ["edit-order-product", id];

function optionPrice(order, product, variant) {
  const previous = order.items.find((item) =>
    item.productId === product.id && item.variantId === (variant?.id ?? null) && (variant || !item.variantName)
  );
  return previous?.unitPrice ?? (variant ? variant.salePrice ?? variant.price : product.salePrice ?? product.basePrice);
}

const newOrder = { items: [] };

export default function OrderModal({ order = newOrder, settings, onClose, onSaved }) {
  const creating = order === newOrder;
  const { t, language } = useLanguage();
  const money = (amount) => formatPrice(amount, language);
  const client = useQueryClient();
  const dialog = useRef(null);
  const nextKey = useRef(0);
  const [picking, setPicking] = useState(false);
  const [rows, setRows] = useState(order.items);
  const [discount, setDiscount] = useState(order.discount ?? 0);
  const [deliveryZone, setDeliveryZone] = useState(order.deliveryZone ?? "DHAKA");
  const [district, setDistrict] = useState(order.district ?? "ঢাকা");
  const [waiveDelivery, setWaiveDelivery] = useState(false);
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  const ids = [...new Set(rows.map((row) => row.productId))];
  const queries = useQueries({
    queries: ids.map((id) => ({
      queryKey: productKey(id),
      queryFn: () => getAdminProduct(id),
      staleTime: 0,
    })),
  });
  const fetched = queries.map(query => query.data?.data);
  const now = useCampaignTime(fetched);
  const products = new Map(ids.map((id, i) => [id, now === null ? fetched[i] : campaignProduct(fetched[i], now)]));
  const save = useMutation({
    mutationFn: (payload) => creating ? createAdminOrder(payload) : editAdminOrder(order.id, payload),
    onSuccess: ({ data }) => onSaved(data),
    onError: (err) => {
      setError(err.message || t("সেভ করা যায়নি।", "Could not save changes."));
      if (err.status === 409) {
        client.invalidateQueries({ queryKey: ["admin-orders"] });
        if (creating) {
          client.invalidateQueries({ queryKey: ["site-settings"] });
          client.invalidateQueries({ queryKey: ["edit-order-product"] });
        }
      }
    },
  });

  const lines = rows.map((row) => {
    const product = products.get(row.productId);
    const variant = product?.variants.find((v) => v.id === row.variantId);
    const needsVariant = product && (product.variants.length > 0 || row.variantId || row.variantName) && !variant;
    const price = product && !needsVariant ? optionPrice(order, product, variant) : 0;
    const stock = variant?.stock ?? product?.stock ?? 0;
    const limit = product?.allowPreorder ? 50 : Math.min(stock, 50);
    const valid = product?.isActive && !needsVariant && Number.isInteger(Number(row.quantity))
      && row.quantity >= 1 && row.quantity <= limit;
    return { row, product, needsVariant, price, stock, limit, valid };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.row.quantity, 0);
  const invalidDiscount = !Number.isInteger(Number(discount)) || discount < 0 || discount > subtotal;
  const freeByProduct = lines.length > 0 && lines.every(({ product }) => hasFreeDelivery(product));
  const zoneCharge = deliveryZone === "DHAKA" ? settings?.deliveryChargeDhaka : settings?.deliveryChargeOutside;
  const deliveryCharge = creating ? (waiveDelivery || freeByProduct ? 0 : zoneCharge) : order.deliveryCharge;
  const ready = lines.length > 0 && lines.every((line) => line.valid) && !invalidDiscount
    && Number.isFinite(deliveryCharge) && !queries.some((query) => query.isFetching);
  const total = subtotal + deliveryCharge - Number(discount);

  function close() {
    if (save.isPending) return;
    if (!dirty || window.confirm(t("সেভ না করে বন্ধ করবেন?", "Discard unsaved changes?"))) onClose();
  }

  function markChanged() {
    setDirty(true);
    setError("");
  }

  function updateRow(id, changes) {
    markChanged();
    setRows(rows.map((row) => row.id === id ? { ...row, ...changes } : row));
  }

  function addProduct(product) {
    setPicking(false);
    client.setQueryData(productKey(product.id), { data: product });
    if (product.variants.length && !product.variants.some((variant) =>
      (product.allowPreorder || variant.stock > 0) && !rows.some((row) => row.variantId === variant.id)
    )) {
      setError(t("সব উপলব্ধ ভ্যারিয়েন্ট যোগ করা আছে। পরিমাণ পরিবর্তন করুন।", "All available variants are already listed. Adjust the quantity instead."));
      return;
    }
    const same = rows.find((row) => row.productId === product.id && !row.variantId);
    if (same) {
      if (product.variants.length) {
        setError(t("আগের পণ্যটির ভ্যারিয়েন্ট বাছুন।", "Choose a variant for the existing item first."));
      } else if (same.quantity >= 50 || (!product.allowPreorder && same.quantity >= product.stock)) {
        setError(t("আর যোগ করা যাবে না।", "Quantity limit reached."));
      } else updateRow(same.id, { quantity: Number(same.quantity) + 1 });
      return;
    }
    markChanged();
    setRows([...rows, {
      id: `new-${nextKey.current++}`, productId: product.id, productName: product.name,
      variantId: null, quantity: 1,
    }]);
  }

  function submit(event) {
    event.preventDefault();
    if (save.isPending || !ready || picking) return;
    const fields = new FormData(event.currentTarget);
    const name = fields.get("name").trim();
    const address = fields.get("address").trim();
    const area = fields.get("area").trim();
    if (!district || ((creating || order.area) && !area)) {
      return setError(t("জেলা নির্বাচন করে থানা বা উপজেলা লিখুন।", "Select the district and enter the thana or upazila."));
    }
    const phone = fields.get("phone").replace(/[০-৯]/g, (digit) => "০১২৩৪৫৬৭৮৯".indexOf(digit))
      .replace(/[\s+-]/g, "").replace(/^88/, "");
    if (name.length < 2 || address.length < 5) {
      return setError(t("নাম অন্তত ২ ও ঠিকানা অন্তত ৫ অক্ষরে লিখুন।", "Enter at least 2 characters for the name and 5 for the address."));
    }
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      return setError(t("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।", "Enter a valid 11-digit Bangladeshi mobile number."));
    }
    save.mutate({
      ...(creating
        ? { orderSource: fields.get("orderSource"), freeDelivery: waiveDelivery }
        : { updatedAt: order.updatedAt }),
      customer: { name, phone, address, district, area, note: fields.get("note").trim(), ...(creating ? { deliveryZone } : {}) },
      items: rows.map(({ productId, variantId, quantity }) => ({ productId, variantId, quantity: Number(quantity) })),
      discount: Number(discount),
      adminNote: fields.get("adminNote").trim(),
      expectedTotal: total,
    });
  }

  return (
    <dialog ref={dialog} aria-labelledby="edit-order-title" onCancel={(e) => { e.preventDefault(); close(); }}
      className="m-auto w-[calc(100%-1rem)] max-w-4xl overflow-hidden rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm">
      <form onSubmit={submit} className="flex max-h-[90dvh] flex-col text-sm"
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.target.tagName === "INPUT") event.preventDefault();
        }}>
        <header className="flex items-center gap-3 bg-slate-900 px-4 py-3 text-white sm:px-6 sm:py-4">
          <span className="grid size-10 place-items-center rounded-xl bg-blue-600">
            {creating ? <Plus size={20} /> : <PencilLine size={20} />}
          </span>
          <div className="flex-1">
            <h2 id="edit-order-title" className="text-lg font-bold">
              {creating ? t("নতুন অর্ডার", "Create order") : t("অর্ডার এডিট", "Edit order")}
            </h2>
            <div className="text-xs font-medium text-slate-300">
              {creating ? t("কনফার্ম করলে স্টক কমবে", "Stock updates on confirmation") : order.orderNumber}
            </div>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">{t("পেন্ডিং", "Pending")}</span>
          <button type="button" onClick={close} disabled={save.isPending} aria-label={t("বন্ধ করুন", "Close")}
            className="rounded-full p-2 hover:bg-slate-700"><X size={19} /></button>
        </header>

        <div className="min-h-0 overflow-y-auto overscroll-contain bg-slate-50 p-3 sm:p-5">
          <fieldset disabled={save.isPending} className="grid min-w-0 items-start gap-4 md:grid-cols-[2fr_3fr]">
            <div className="space-y-4">
              <section className="space-y-3 rounded-xl border border-sky-200 bg-white p-4 text-xs font-semibold text-slate-700">
                <h3 className="flex items-center gap-2 text-sm font-bold text-sky-800">
                  <UserRound size={17} />{t("কাস্টমারের তথ্য", "Customer details")}
                </h3>
                {creating && (
                  <label className="block">{t("অর্ডারের উৎস", "Order source")}
                    <select name="orderSource" className={input} onChange={markChanged} defaultValue="MESSENGER">
                      {Object.entries(manualOrderSources).map(([key, labels]) =>
                        <option key={key} value={key}>{t(...labels)}</option>
                      )}
                    </select>
                  </label>
                )}
                <label className="block">{t("কাস্টমারের নাম", "Customer name")}
                  <input name="name" defaultValue={order.customerName} onChange={markChanged}
                    required minLength={2} maxLength={60} className={input} />
                </label>
                <label className="block">{t("মোবাইল নম্বর", "Phone number")}
                  <input name="phone" type="tel" defaultValue={order.phone} onChange={markChanged}
                    required maxLength={22} className={input} />
                </label>
                {creating ? (
                  <label className="block">{t("ডেলিভারি এলাকা", "Delivery zone")}
                    <select className={input} value={deliveryZone}
                      onChange={(e) => {
                        markChanged();
                        setDeliveryZone(e.target.value);
                        setDistrict(e.target.value === "DHAKA" ? "ঢাকা" : "");
                      }}>
                      <option value="DHAKA">{t("ঢাকার ভেতরে", "Inside Dhaka")}</option>
                      <option value="OUTSIDE_DHAKA">{t("ঢাকার বাইরে", "Outside Dhaka")}</option>
                    </select>
                  </label>
                ) : <p className="font-medium text-slate-500">{t("ঠিকানা বদলালে ডেলিভারি চার্জ বদলাবে না।", "Editing the address keeps the existing delivery charge.")}</p>}
                <label className="block">{t("জেলা", "District")}
                  <select className={input} value={district} required onChange={(e) => {
                    markChanged();
                    setDistrict(e.target.value);
                    if (creating && e.target.value !== "ঢাকা") setDeliveryZone("OUTSIDE_DHAKA");
                  }}>
                    <option value="" disabled>{t("জেলা নির্বাচন করুন", "Select district")}</option>
                    {order.district && !BD_DISTRICTS.includes(order.district) && <option>{order.district}</option>}
                    {BD_DISTRICTS.map((name) => <option key={name}>{name}</option>)}
                  </select>
                </label>
                <label className="block">{t("থানা / উপজেলা", "Thana / Upazila")}
                  <input name="area" defaultValue={order.area ?? ""} onChange={markChanged}
                    required={creating || Boolean(order.area)} maxLength={80} className={input} />
                </label>
                <label className="block">{t("বিস্তারিত ঠিকানা", "Street or village address")}
                  <textarea name="address" defaultValue={order.address} onChange={markChanged} rows={2}
                    required minLength={5} maxLength={250} className={input} />
                </label>
                <label className="block">{t("কাস্টমার নোট (কুরিয়ারে যাবে)", "Customer note (sent to courier)")}
                  <textarea name="note" defaultValue={order.note ?? ""} onChange={markChanged}
                    rows={2} maxLength={250} className={input} />
                </label>
              </section>
              <label className="block rounded-xl border border-violet-200 bg-violet-50 p-4">
                <span className="flex items-center gap-2 font-bold text-violet-900">
                  <StickyNote size={17} />{t("অ্যাডমিন নোট", "Admin note")}
                </span>
                <textarea name="adminNote" defaultValue={order.adminNote ?? ""} maxLength={250} rows={2}
                  className={input} onChange={markChanged} placeholder={creating
                    ? t("ক্যাম্পেইনের নাম বা কথোপকথনের তথ্য", "Campaign name or conversation notes")
                    : t("ফোনে কী কথা হয়েছে?", "Add call details…")} />
                <span className="text-xs text-violet-800">{t("শুধু অ্যাডমিন দেখবেন", "Visible only to admins")}</span>
              </label>
            </div>

            <div className="min-w-0 space-y-4">
              <section className="space-y-3 rounded-xl border border-blue-200 bg-white p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-bold text-blue-900">
                    <ShoppingBag size={17} />{t("অর্ডারের পণ্য", "Order items")}
                  </h3>
                  <button type="button" onClick={() => setPicking(!picking)} aria-expanded={picking}
                    className="flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100">
                    {picking ? <X size={15} /> : <Plus size={15} />}
                    {picking ? t("খোঁজা বন্ধ করুন", "Close search") : t("পণ্য যোগ করুন", "Add product")}
                  </button>
                </div>
                {picking && <OrderProductPicker onAdd={addProduct} />}
                {!rows.length && !picking && <p className="text-slate-600">{t("অন্তত একটি পণ্য যোগ করুন।", "Add at least one product.")}</p>}
                {lines.map(({ row, product, needsVariant, price, stock, limit, valid }) => {
                  const query = queries[ids.indexOf(row.productId)];
                  const title = product?.name ?? row.productName;
                  return (
                    <div key={row.id} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 break-words font-semibold">{title}</p>
                        <button type="button" aria-label={t("পণ্য সরান", "Remove product") + " " + title}
                          className="shrink-0 rounded-lg bg-rose-50 p-2 text-rose-700 hover:bg-rose-100"
                          onClick={() => { markChanged(); setRows(rows.filter((r) => r.id !== row.id)); }}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                      {query.isLoading ? <Loader2 className="animate-spin" size={18} /> : !product ? (
                        <button type="button" onClick={() => query.refetch()} className="text-rose-700 underline">
                          {t("পণ্য লোড হয়নি। আবার চেষ্টা করুন", "Unable to load product. Retry")}
                        </button>
                      ) : (
                        <>
                          {product.variants.length > 0 && (
                            <select className={input} required value={needsVariant ? "" : row.variantId}
                              aria-label={t("ভ্যারিয়েন্ট", "Variant") + " " + title}
                              onChange={(e) => updateRow(row.id, { variantId: e.target.value })}>
                              <option value="" disabled>{t("ভ্যারিয়েন্ট বাছুন", "Choose a variant")}</option>
                              {product.variants.map((variant) => {
                                const taken = rows.some((other) => other.id !== row.id && other.variantId === variant.id);
                                return (
                                  <option key={variant.id} value={variant.id} disabled={taken || (!product.allowPreorder && !variant.stock)}>
                                    {variant.name} · {money(optionPrice(order, product, variant))}
                                    {taken ? t(" (যোগ করা হয়েছে)", " (added)") : !variant.stock && !product.allowPreorder ? t(" (স্টক নেই)", " (sold out)") : ""}
                                  </option>
                                );
                              })}
                            </select>
                          )}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                              <button type="button" aria-label={t("কমান", "Decrease quantity")} className={step} disabled={row.quantity <= 1}
                                onClick={() => updateRow(row.id, { quantity: Number(row.quantity) - 1 })}><Minus size={15} /></button>
                              <input type="number" min={1} max={limit} required value={row.quantity}
                                className="w-12 text-center font-bold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                                aria-label={t("পরিমাণ", "Quantity") + " " + title}
                                onChange={(e) => updateRow(row.id, { quantity: e.target.value })} />
                              <button type="button" aria-label={t("বাড়ান", "Increase quantity")} className={step} disabled={row.quantity >= limit}
                                onClick={() => updateRow(row.id, { quantity: Number(row.quantity) + 1 })}><Plus size={15} /></button>
                            </div>
                            {!needsVariant && (
                              <div className="text-right">
                                <div className="font-bold">{money(price * row.quantity)}</div>
                                <div className="text-xs text-slate-600">{money(price)} × {row.quantity || 0}</div>
                              </div>
                            )}
                          </div>
                          <p className={valid ? "text-xs text-emerald-700" : "text-xs font-semibold text-rose-700"}>
                            {!product.isActive ? t("পণ্যটি নিষ্ক্রিয়", "Inactive product")
                              : needsVariant && !product.variants.length ? t("ভ্যারিয়েন্টটি আর নেই। পণ্যটি সরিয়ে আবার যোগ করুন।", "Variant removed. Remove and re-add this product.")
                              : needsVariant ? t("সঠিক ভ্যারিয়েন্ট বাছুন", "Select an available variant")
                              : !valid ? t("পরিমাণ ঠিক করুন। সর্বোচ্চ ", "Adjust quantity. Maximum ") + limit
                              : product.allowPreorder && stock < row.quantity ? t("প্রি-অর্ডার", "Preorder")
                              : t("স্টকে আছে ", "In stock · ") + stock}
                          </p>
                        </>
                      )}
                    </div>
                  );
                })}
              </section>

              <section className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-slate-800">
                <div className="flex justify-between"><span>{t("পণ্যের মোট দাম", "Subtotal")}</span><strong>{money(subtotal)}</strong></div>
                <div className="flex justify-between"><span>{t("ডেলিভারি চার্জ", "Delivery charge")}</span>
                  <span>{Number.isFinite(deliveryCharge) ? formatDeliveryCharge(deliveryCharge, language) : "—"}</span>
                </div>
                {creating && (
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={waiveDelivery || freeByProduct} disabled={freeByProduct}
                      onChange={(e) => { markChanged(); setWaiveDelivery(e.target.checked); }} />
                    {freeByProduct ? t("পণ্যের অফারে ফ্রি ডেলিভারি", "Free delivery included") : t("ডেলিভারি চার্জ মওকুফ", "Waive delivery charge")}
                  </label>
                )}
                {creating && !Number.isFinite(deliveryCharge) && (
                  <button type="button" className="text-rose-800 underline"
                    onClick={() => client.invalidateQueries({ queryKey: ["site-settings"] })}>
                    {t("ডেলিভারি চার্জ আবার লোড করুন", "Reload delivery charges")}
                  </button>
                )}
                <label className="flex items-center justify-between gap-2 font-bold text-emerald-900">
                  {t("ছাড় (৳)", "Discount (৳)")}
                  <input type="number" inputMode="numeric" min={0} max={subtotal} value={discount}
                    onChange={(e) => { markChanged(); setDiscount(e.target.value); }}
                    className="w-28 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-right focus:ring-2 focus:ring-emerald-400" />
                </label>
                {invalidDiscount && <p role="alert" className="text-xs text-rose-700">{t("ছাড় শূন্য থেকে পণ্যের মোট দাম পর্যন্ত পূর্ণ টাকায় দিন।", "Use whole taka from zero to the subtotal.")}</p>}
              </section>
            </div>
          </fieldset>
        </div>

        <footer className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
          {error && <p role="alert" className="mb-2 rounded-lg bg-rose-50 p-2 text-rose-800">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div aria-live="polite">
              <div className="text-xs font-semibold text-slate-600">{t("সর্বমোট (COD)", "Total (COD)")}</div>
              <div className="text-xl font-bold text-emerald-800">{ready ? money(total) : "—"}</div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" disabled={save.isPending} onClick={close}
                className="rounded-xl border border-slate-300 px-3 py-2 font-semibold hover:bg-slate-100">{t("বন্ধ", "Close")}</button>
              <button type="submit" disabled={!ready || save.isPending || picking || !dirty}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 font-bold text-white hover:bg-blue-700 disabled:opacity-50 sm:px-5">
                {save.isPending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                {creating ? t("অর্ডার তৈরি করুন", "Create order") : t("সেভ করুন", "Save changes")}
              </button>
            </div>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
