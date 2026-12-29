"use client";

import { useState } from "react";
import { BottleWine, Shirt, Weight, Boxes, SlidersHorizontal, Trash2, WandSparkles, X } from "lucide-react";
import { useLanguage } from "@/components/shared/LanguageProvider";
import { buildVariantRows } from "@/lib/productVariants";

const templates = [
  ["বোতল", "Bottle", BottleWine, ["color", "ml"]],
  ["পোশাক", "Clothing", Shirt, ["color", "size"]],
  ["ওজন", "Weight", Weight, ["weight"]],
  ["প্যাক / কম্বো", "Pack / Combo", Boxes, ["package"]],
  ["কাস্টম", "Custom", SlidersHorizontal, ["size"]],
];
const options = {
  color: ["রং", "Color", "Green, Pink, Black"],
  ml: ["ধারণক্ষমতা (mL)", "Capacity (mL)", "350, 500"],
  size: ["সাইজ / কাস্টম", "Size / Custom", "S, M, L"],
  in: ["মাপ (ইঞ্চি)", "Dimensions (in)", "8, 10, 12"],
  weight: ["ওজন", "Weight", "250 g, 1 kg"],
  package: ["প্যাকেজ", "Package", "Single, Pack of 3"],
};
const group = (type) => ({ type, values: [], draft: "" });
const split = (draft) => draft.split(/[,，\n]/).map((v) => v.trim()).filter(Boolean);
const allValues = ({ values, draft }) => [...new Set([...values, ...split(draft)])];

export default function VariantBuilder({ variants, onGenerate }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(variants.length === 0);
  const [template, setTemplate] = useState(0);
  const [groups, setGroups] = useState(() => templates[0][3].map(group));
  const change = (i, patch) => setGroups(groups.map((g, j) => i === j ? { ...g, ...patch } : g));
  const prepared = groups.map((g) => ({ type: g.type, values: allValues(g) }));
  const rows = buildVariantRows(prepared, variants);
  const canAdd = groups.length < 2 && groups[0]?.type !== "package";
  const pill = "inline-flex items-center gap-1 rounded-lg border px-2.5 py-2 font-semibold hover:border-orange-400";

  return (
    <div className="space-y-3 text-xs text-slate-700">
      <button type="button" role="switch" aria-checked={open} onClick={() => setOpen(!open)}
        className="flex items-center gap-2 font-semibold">
        <span className={"flex h-5 w-9 rounded-full p-0.5 " + (open ? "justify-end bg-orange-500" : "bg-slate-300")}>
          <span className="size-4 rounded-full bg-white shadow" />
        </span>
        {t("ভ্যারিয়েন্ট তৈরি করুন", "Variant builder")}
      </button>
      {open && <>
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2">
          <strong className="px-1">{t("টেমপ্লেট", "Templates")}</strong>
          {templates.map(([bn, en, Icon, types], i) => (
            <button key={en} type="button" aria-pressed={template === i}
              onClick={() => {
                setTemplate(i);
                setGroups(types.map((type) => groups.find((g) => g.type === type) || group(type)));
              }}
              className={pill + (template === i ? " border-orange-500 bg-orange-50 text-orange-700" : " border-slate-200")}>
              <Icon size={15} />{t(bn, en)}
            </button>
          ))}
        </div>
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {groups.map((g, i) => {
            const commit = () => change(i, { values: allValues(g), draft: "" });
            const remove = (value) => change(i, { values: g.values.filter((v) => v !== value) });
            const other = groups[1 - i];
            return (
              <div key={i} className="flex flex-wrap items-center gap-2 p-3">
                <select aria-label={t("অপশনের ধরন", "Option type")} value={g.type}
                  className="rounded-lg border border-slate-200 bg-white p-2 font-semibold"
                  onChange={(e) => { setTemplate(-1); change(i, { type: e.target.value }); }}>
                  {Object.entries(options).filter(([type]) => !other ||
                    (other.type === "color" ? !["color", "package"].includes(type) : type === "color")
                  ).map(([type, [bn, en]]) => <option key={type} value={type}>{t(bn, en)}</option>)}
                </select>
                {g.values.map((value) => (
                  <button key={value} type="button" onClick={() => remove(value)}
                    aria-label={t("বাদ দিন ", "Remove ") + value}
                    className="flex max-w-full items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 wrap-anywhere">
                    {g.type === "color" && /^[a-z]+$|^#[a-f0-9]{6}$/i.test(value) &&
                      <span className="size-3 rounded-full border border-black/10" style={{ backgroundColor: value }} />}
                    {value}<X size={13} />
                  </button>
                ))}
                <input value={g.draft} placeholder={options[g.type][2]} aria-label={t(...options[g.type].slice(0, 2))}
                  className="h-9 min-w-28 flex-1 rounded-lg border border-slate-200 px-2 focus:border-orange-500"
                  onChange={(e) => change(i, { draft: e.target.value })}
                  onKeyDown={(e) => {
                    if (!e.nativeEvent.isComposing && ["Enter", ","].includes(e.key)) {
                      e.preventDefault();
                      commit();
                    }
                  }} />
                <button type="button" onClick={commit} className={pill + " border-orange-200 text-orange-700"}>
                  {t("+ মান যোগ", "+ Add value")}
                </button>
                <button type="button" aria-label={t("অপশন মুছুন", "Remove option")} className="p-2 text-red-500"
                  onClick={() => { setTemplate(-1); setGroups(groups.filter((_, j) => j !== i)); }}>
                  <Trash2 size={16} />
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {canAdd && <button type="button" className={pill + " border-dashed border-orange-400 text-orange-700"}
            onClick={() => { setTemplate(-1); setGroups([...groups, group(groups[0]?.type === "color" ? "size" : "color")]); }}>
            {t("+ অপশন যোগ", "+ Add option")}
          </button>}
          <button type="button" disabled={!rows?.length}
            className="ml-auto inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 font-bold text-white hover:bg-orange-700 disabled:bg-slate-400"
            onClick={() => {
              onGenerate(rows);
              setGroups(prepared.map((g) => ({ ...g, draft: "" })));
            }}>
            <WandSparkles size={16} />
            {t(`${rows?.length ?? 0}টি নতুন ভ্যারিয়েন্ট তৈরি করুন`, `Generate ${rows?.length ?? 0} new variants`)}
          </button>
        </div>
        <p role="status" className={rows ? "text-slate-500" : "text-red-600"}>
          {!rows ? t("সঠিক মাপ দিন এবং একবারে সর্বোচ্চ ২০০টি কম্বিনেশন বানান।", "Check measurements and generate up to 200 combinations at once.")
            : groups.length > 0 && prepared.every((g) => g.values.length) && !rows.length
              ? t("সবগুলো আগেই যোগ করা হয়েছে।", "All combinations already exist.")
              : t("মান লিখে Enter চাপুন। শুধু তৈরি করা সারিগুলো সেভ হবে। নিচে দাম ও স্টক দিন।", "Press Enter to add values. Only generated rows are saved. Set prices and stock below.")}
        </p>
      </>}
    </div>
  );
}
