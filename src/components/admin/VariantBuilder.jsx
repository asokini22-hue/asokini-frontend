"use client";

import { useState } from "react";
import { BottleWine, Shirt, Weight, Boxes, SlidersHorizontal, Trash2, Copy, Plus } from "lucide-react";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { buildVariantRows } from "@/lib/productVariants";
import { formatPrice } from "@/lib/utils";

const templates = [
  ["package", "প্যাক / কম্বো", "Pack / Combo", Boxes],
  ["ml", "বোতল", "Bottle", BottleWine],
  ["size", "পোশাক", "Clothing", Shirt],
  ["weight", "ওজন", "Weight", Weight],
  ["custom", "কাস্টম", "Custom", SlidersHorizontal],
];
const input = "mt-1 h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";
const action = "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold";
const split = (text) => text.split(/[,，]/).map((value) => value.trim()).filter(Boolean);

function expand(row, variants) {
  if (row.kind === "package") return;
  if (!/[,，]/.test(row.size + row.color)) return;
  const groups = [];
  if (row.color.trim()) groups.push({ type: "color", values: split(row.color) });
  if (row.size.trim()) groups.push({ type: row.measurement, values: split(row.size) });
  return buildVariantRows(groups, variants.filter((v) => v !== row));
}

export default function VariantBuilder({ variants, setVariants, nextKey, defaults, stock }) {
  const { t, language } = useLanguage();
  const [bulk, setBulk] = useState({ price: "", salePrice: "", stock: "" });
  const fields = [
    ["price", t("রেগুলার দাম (৳)", "Regular (৳)")],
    ["salePrice", t("অফার দাম (৳)", "Offer (৳)")],
    ["stock", t("স্টক", "Stock")],
  ];
  const patch = (key, data) => setVariants((rows) => rows.map((row) => row.key === key ? { ...row, ...data } : row));
  const add = (type, source) => {
    const previous = variants.at(-1);
    const row = {
      key: nextKey(), kind: type === "package" ? "package" : "options",
      measurement: ["ml", "in", "weight"].includes(type) ? type : "custom",
      name: "", color: "", size: "", sku: "",
      price: source?.price ?? previous?.price ?? defaults.basePrice,
      salePrice: source?.salePrice ?? previous?.salePrice ?? defaults.salePrice,
      stock: variants.length ? 0 : defaults.stock,
    };
    if (source) Object.assign(row, { kind: source.kind, measurement: source.measurement,
      name: source.name, color: source.color, size: source.size });
    setVariants((rows) => [...rows, row]);
  };
  const apply = () => {
    const changes = Object.fromEntries(Object.entries(bulk).filter(([, value]) => value !== ""));
    setVariants((rows) => rows.map((row) => ({ ...row, ...changes })));
    setBulk({ price: "", salePrice: "", stock: "" });
  };
  const replace = (row, combinations) => {
    const additions = combinations.map((option, i) => ({
      ...row, ...option, key: i ? nextKey() : row.key, id: i ? undefined : row.id, sku: i ? "" : row.sku,
    }));
    setVariants((rows) => rows.flatMap((v) => v.key === row.key ? additions : [v]));
  };
  const typeOf = (row) => row.kind === "package" ? "package" : row.measurement;
  return (
    <div className="space-y-4 text-xs font-semibold text-slate-700"
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target.tagName === "INPUT" && !event.nativeEvent.isComposing) {
          event.preventDefault();
        }
      }}>
      <div className="flex flex-wrap items-center gap-2">
        {templates.map(([type, bn, en, Icon]) => (
          <button key={type} type="button" onClick={() => add(type)}
            className={action + " border border-slate-200 bg-white hover:border-orange-400 hover:bg-orange-50 hover:text-orange-700"}>
            <Icon size={16} className="text-orange-600" />{t(bn, en)}<Plus size={13} />
          </button>
        ))}
      </div>
      {variants.length > 0 && <>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <strong className="text-sm text-slate-900">{t("ভ্যারিয়েন্ট", "Variants")} ({variants.length})</strong>
          <span>{t("মোট স্টক", "Total stock")} · {stock}</span>
        </div>
        {variants.length > 1 && (
          <details className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <summary className="cursor-pointer text-slate-800">{t("সব সারিতে একই দাম বা স্টক দিন", "Set prices or stock for all rows")}</summary>
            <div className="mt-2 grid grid-cols-2 items-end gap-2 sm:grid-cols-4">
              {fields.map(([field, label]) => (
                <label key={field}>{label}
                  <input className={input} type="number" min={field === "price" ? 1 : 0} value={bulk[field]} data-bulk-price=""
                    placeholder={t("অপরিবর্তিত", "Keep current")}
                    onChange={(e) => setBulk({ ...bulk, [field]: e.target.value })} />
                </label>
              ))}
              <button type="button" onClick={apply} disabled={!Object.values(bulk).some(Boolean)}
                className={action + " h-10 bg-slate-900 text-white disabled:opacity-40"}>{t("সবগুলোতে দিন", "Apply to all")}</button>
            </div>
            {Object.values(bulk).some(Boolean) && (
              <button type="button" className="mt-2 text-slate-600 underline" onClick={() => setBulk({ price: "", salePrice: "", stock: "" })}>
                {t("বাতিল করুন", "Discard bulk changes")}
              </button>
            )}
          </details>
        )}
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          {variants.map((row, index) => {
            const combinations = expand(row, variants);
            const isPack = row.kind === "package";
            const invalidOffer = row.salePrice !== "" && Number(row.salePrice) > Number(row.price);
            const effective = row.salePrice === "" ? row.price : row.salePrice;
            const change = (field) => (event) => patch(row.key, { [field]: event.target.value });
            return (
              <div key={row.key} className="space-y-2 p-3 focus-within:bg-orange-50/40">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-400">#{index + 1}</span>
                  <select aria-label={t("ধরন", "Type")} className="max-w-full rounded-lg border border-slate-200 bg-white p-1.5"
                    value={typeOf(row)} onChange={(e) => patch(row.key, {
                      kind: e.target.value === "package" ? "package" : "options",
                      measurement: e.target.value === "package" ? "custom" : e.target.value,
                    })}>
                    <option value="package">{t("প্যাকেজ / নাম", "Package / name")}</option>
                    <option value="custom">{t("রং / সাইজ", "Color / size")}</option>
                    <option value="ml">{t("বোতল (mL)", "Bottle (mL)")}</option>
                    <option value="in">{t("মাপ (ইঞ্চি)", "Size (inches)")}</option>
                    <option value="weight">{t("ওজন", "Weight")}</option>
                  </select>
                  <span className="ml-auto text-orange-700">
                    {row.price && !invalidOffer ? t("বিক্রয়মূল্য ", "Selling price ") + formatPrice(effective, language) : ""}
                  </span>
                  <button type="button" aria-label={t("কপি করুন", "Duplicate")} onClick={() => add(typeOf(row), row)}
                    className="rounded-lg p-2 hover:bg-slate-100"><Copy size={16} /></button>
                  <button type="button" aria-label={t("মুছুন", "Remove")} onClick={() => setVariants((rows) => rows.filter((v) => v.key !== row.key))}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
                </div>
                <div className="grid grid-cols-2 items-end gap-2 md:grid-cols-[2.4fr_1fr_1fr_0.85fr_1fr]">
                  {isPack ? (
                    <label className="col-span-2 md:col-span-1">{t("প্যাকেজের নাম", "Package name")}
                      <input required className={input} value={row.name} placeholder={t("যেমন ৩ পিস", "e.g. Pack of 3")} onChange={change("name")} />
                    </label>
                  ) : (
                    <div className="col-span-2 grid grid-cols-2 gap-2 md:col-span-1">
                      <label>{t("রং", "Color")}<input className={input} value={row.color} placeholder="Green" onChange={change("color")} /></label>
                      <label>{({ ml: "mL", in: t("ইঞ্চি", "Inches"), weight: t("ওজন", "Weight") })[row.measurement] || t("সাইজ", "Size")}
                        <input required={!row.color.trim() || row.measurement !== "custom"} className={input} value={row.size}
                          placeholder={({ ml: "350", in: "10", weight: "250 g" })[row.measurement] || "XL"} onChange={change("size")} />
                      </label>
                    </div>
                  )}
                  {fields.map(([field, label]) => (
                    <label key={field}>{label}
                      <input type="number" required={field !== "salePrice"} min={field === "price" ? 1 : 0}
                        max={field === "salePrice" && row.price ? row.price : undefined}
                        className={input} value={row[field]} placeholder={field === "salePrice" ? t("ঐচ্ছিক", "Optional") : "0"}
                        onChange={change(field)} />
                    </label>
                  ))}
                  <label>SKU<input className={input} value={row.sku} onChange={change("sku")} placeholder={t("ঐচ্ছিক", "Optional")} /></label>
                </div>
                {invalidOffer && <p role="alert" className="text-red-600">{t("অফার দাম রেগুলার দামের বেশি হতে পারে না।", "Offer price cannot exceed regular price.")}</p>}
                {combinations !== undefined && (combinations?.length ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => replace(row, combinations)} className={action + " bg-orange-600 text-white"}>
                      {t(`${combinations.length}টি সারি তৈরি করুন`, `Generate ${combinations.length} rows`)}
                    </button>
                    <span>{t("প্রতি সারিতে এই দাম ও স্টক বসবে।", "Each row gets this price and stock.")}</span>
                  </div>
                ) : <p className="text-red-600">{t("মাপ ও ডুপ্লিকেট যাচাই করুন। একবারে সর্বোচ্চ ২০০টি।", "Check measurements and duplicates. Maximum 200 combinations at once.")}</p>)}
              </div>
            );
          })}
        </div>
        <button type="button" onClick={() => add(typeOf(variants.at(-1)))} className={action + " border border-dashed border-orange-400 text-orange-700"}>
          <Plus size={16} />{t("আরেকটি যোগ করুন", "Add another")}
        </button>
      </>}
    </div>
  );
}
