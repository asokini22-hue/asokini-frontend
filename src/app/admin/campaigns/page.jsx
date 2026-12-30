"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, Clock3, Eye, Loader2, Megaphone, Search, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/shared/LanguageProvider";
import CampaignBanner from "@/components/shop/CampaignBanner";
import { getProducts } from "@/services/product.service";
import { getAdminProduct, saveProductCampaign } from "@/services/admin.service";
import { dhakaInput, dhakaInstant, campaignState } from "@/lib/campaignTime.mjs";
import { formatPrice } from "@/lib/utils";

const field = "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 shadow-xs outline-none focus:border-green-700 focus:ring-2 focus:ring-green-100";
const row = "grid gap-1.5 text-sm font-bold text-slate-800 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-center";
const card = "min-w-0 rounded-2xl border border-slate-200 bg-white shadow-xs";
const spinner = <Loader2 className="mx-auto my-10 animate-spin text-green-800" />;
const pageSize = 24;

function Switch({ label, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-slate-800">
      <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${checked ? "bg-green-800" : "bg-slate-300"}`}>
        <span className={`size-5 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-5" : ""}`} />
      </span>
      {label}
    </button>
  );
}

function CampaignEditor({ product }) {
  const { t, language } = useLanguage();
  const client = useQueryClient();
  const money = value => formatPrice(value, language);
  const existing = product.campaign;
  const options = product.variants?.length ? product.variants :
    [{ id: null, name: product.name, price: product.basePrice, salePrice: product.salePrice }];
  const [now, setNow] = useState(() => Date.now());
  const [name, setName] = useState(existing?.name ?? "");
  const [enabled, setEnabled] = useState(existing?.enabled ?? false);
  const [countdown, setCountdown] = useState(existing?.showCountdown ?? true);
  const [expiry, setExpiry] = useState(existing?.afterExpiry ?? "regular");
  const [start, setStart] = useState(() => dhakaInput(existing?.startAt ?? now));
  const [end, setEnd] = useState(() => dhakaInput(existing?.endAt ?? now + 86400000));
  const [prices, setPrices] = useState(() => options.map(option =>
    existing?.prices.find(p => p.variantId === option.id)?.price ?? ""));
  const [index, setIndex] = useState(() => Math.max(0, prices.findIndex(value => value !== "")));
  const [error, setError] = useState("");
  const option = options[index];
  const startMs = dhakaInstant(start);
  const endMs = dhakaInstant(end);
  const validDates = endMs > startMs;
  const previewAt = validDates ? Math.max(startMs, Math.min(now, endMs - 1000)) : null;
  const previewPrice = Number(prices[index]);
  const validPrice = (value, item) => Number.isInteger(Number(value)) && Number(value) > 0 &&
    Number(value) < item.price && Number(value) <= (item.salePrice ?? item.price);
  const state = campaignState(existing, now);
  const labels = { off: t("বন্ধ", "Off"), scheduled: t("নির্ধারিত", "Scheduled"),
    active: t("চলছে", "Live"), expired: t("শেষ", "Expired") };

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const save = useMutation({
    mutationFn: campaign => saveProductCampaign(product.id, { updatedAt: product.updatedAt, campaign }),
    onSuccess: (response, campaign) => {
      client.setQueryData(["campaign-editor", product.id], response);
      for (const key of ["campaign-products", "admin-products", "product", "products", "products-infinite", "admin-product", "edit-order-product"]) {
        client.invalidateQueries({ queryKey: [key] });
      }
      toast.success(campaign ? t("ক্যাম্পেইন সেভ হয়েছে।", "Campaign saved.") : t("ক্যাম্পেইন মুছে ফেলা হয়েছে।", "Campaign removed."));
    },
    onError: err => setError(err.message || t("সেভ করা যায়নি।", "Could not save campaign.")),
  });

  function submit(event) {
    event.preventDefault();
    if (save.isPending) return;
    if (existing && !enabled) {
      save.mutate({ ...existing, enabled: false });
      return;
    }
    if (!enabled) return setError(t("আগে ক্যাম্পেইন চালু করুন।", "Enable the campaign first."));
    if (!name.trim()) return setError(t("ক্যাম্পেইনের নাম দিন।", "Enter a campaign name."));
    if (!validDates || endMs <= now) return setError(t("শেষের সময় শুরু ও বর্তমান সময়ের পরে হতে হবে।", "End time must be after the start and in the future."));
    const amounts = [];
    for (const [i, value] of prices.entries()) {
      if (value === "") continue;
      if (!validPrice(value, options[i])) {
        setIndex(i);
        return setError(t("অফার মূল্য রেগুলার দামের কম এবং বর্তমান বিক্রয়মূল্যের মধ্যে রাখুন।", "Use a positive whole price below regular and no higher than the current selling price."));
      }
      amounts.push({ variantId: options[i].id, price: Number(value) });
    }
    if (!amounts.length) return setError(t("অন্তত একটি অফার মূল্য দিন।", "Enter at least one campaign price."));
    save.mutate({ enabled, name: name.trim(), showCountdown: countdown, afterExpiry: expiry,
      startAt: new Date(startMs).toISOString(), endAt: new Date(endMs).toISOString(), prices: amounts });
  }

  return (
    <form onSubmit={submit} onChange={() => setError("")} className="grid items-start gap-5 xl:grid-cols-[1.1fr_1fr]">
      <fieldset disabled={save.isPending} className={card + " space-y-4 p-4 sm:p-6"}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <Switch checked={enabled} onChange={setEnabled} label={t("ক্যাম্পেইন চালু", "Enable campaign")} />
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{t("সেভ করা অবস্থা", "Saved status")} · {labels[state]}</span>
        </div>
        <fieldset disabled={!enabled} className="min-w-0 space-y-4 disabled:opacity-60">
          <label className={row}>{t("ক্যাম্পেইনের নাম", "Campaign name")}
            <input required maxLength={65} value={name} placeholder="Winter Flash Sale" onChange={e => setName(e.target.value)} className={field} />
          </label>
          <div className={row}>
            <span>{t("সময় অঞ্চল", "Time zone")}</span>
            <span className="flex items-center gap-2 font-medium"><Clock3 className="size-4 text-green-800"/>Asia/Dhaka (UTC+6)</span>
          </div>
          <label className={row}>{t("শুরু", "Start date")}
            <input type="datetime-local" required value={start} onChange={e => setStart(e.target.value)} className={field} />
          </label>
          <label className={row}>{t("শেষ", "End date")}
            <input type="datetime-local" required value={end} onChange={e => setEnd(e.target.value)} className={field} />
          </label>
          <div className={row}>
            <span>{t("কাউন্টডাউন", "Countdown")}</span>
            <Switch label={t("সময় দেখান", "Show countdown")} checked={countdown} onChange={setCountdown} />
          </div>
          <label className={row}>{t("শেষ হওয়ার পর", "After expiry")}
            <select className={field} value={expiry} onChange={e => setExpiry(e.target.value)}>
              <option value="regular">{t("রেগুলার দাম ফিরবে", "Restore regular price")}</option>
              <option value="previous">{t("আগের বিক্রয়মূল্য ফিরবে", "Restore previous selling price")}</option>
            </select>
          </label>
          <div className="rounded-xl border border-green-100 bg-green-50/50 p-3">
            <h3 className="text-sm font-bold text-green-950">{t("ক্যাম্পেইনের মূল্য (৳)", "Campaign price (৳)")}</h3>
            {options.length > 1 && <p className="mt-1 text-xs text-slate-600">{t("অফার দিতে না চাইলে সেই ভ্যারিয়েন্টের ঘর খালি রাখুন।", "Leave a variant blank to exclude it.")}</p>}
            <div className="mt-2 max-h-72 divide-y divide-green-100 overflow-y-auto">
              {options.map((item, i) => (
                <label key={item.id ?? "base"} className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-2 py-2 text-sm">
                  <span className="min-w-0 wrap-anywhere font-semibold">{item.name}
                    <span className="block text-xs font-normal text-slate-600">{t("রেগুলার", "Regular")} {money(item.price)} · {t("বর্তমান", "Selling")} {money(item.salePrice ?? item.price)}</span>
                  </span>
                  <input type="number" inputMode="numeric" placeholder="৳" min={1} max={Math.min(item.price - 1, item.salePrice ?? item.price)} step={1}
                    className={field} value={prices[i]} onFocus={() => setIndex(i)}
                    onChange={e => setPrices(prices.map((p, j) => j === i ? e.target.value : p))} />
                </label>
              ))}
            </div>
          </div>
        </fieldset>
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="submit" disabled={save.isPending || (!enabled && !existing?.enabled)}
            className="flex min-h-11 items-center gap-2 rounded-xl bg-green-800 px-5 font-bold text-white hover:bg-green-900 disabled:opacity-50">
            {save.isPending ? <Loader2 className="size-4 animate-spin"/> : <Check className="size-4"/>}
            {enabled ? t("সেভ করুন", "Save changes") : t("ক্যাম্পেইন বন্ধ করুন", "Disable campaign")}
          </button>
          {existing && <button type="button" className="flex items-center gap-1 text-sm font-semibold text-red-700"
            onClick={() => { if (window.confirm(t("ক্যাম্পেইন মুছে ফেলে পণ্যের আগের দাম ফিরিয়ে আনবেন?", "Remove this campaign and restore the previous price?"))) save.mutate(null); }}>
            <Trash2 className="size-4"/>{t("মুছুন", "Remove")}
          </button>}
        </div>
      </fieldset>

      <aside className={card + " overflow-hidden xl:sticky xl:top-6"}>
        <h2 className="flex items-center gap-2 bg-[#174d20] px-5 py-3.5 text-lg font-bold text-white"><Eye className="size-5"/>{t("ক্রেতা যেভাবে দেখবেন", "Storefront preview")}</h2>
        <div className="space-y-4 p-4 sm:p-5">
          <div className="font-semibold text-slate-900">{product.name}</div>
          {options.length > 1 && <select aria-label={t("প্রিভিউ ভ্যারিয়েন্ট", "Preview variant")} className={field} value={index} onChange={e => setIndex(Number(e.target.value))}>
            {options.map((item, i) => <option key={item.id} value={i}>{item.name}</option>)}
          </select>}
          {enabled && validDates && validPrice(previewPrice, option) ?
            <CampaignBanner campaign={{ name: name.trim() || t("ক্যাম্পেইন", "Campaign"), endAt: new Date(endMs).toISOString(), showCountdown: countdown }}
              regular={option.price} price={previewPrice} previewAt={previewAt}/> :
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
              <strong className="mb-1 block text-2xl text-orange-700">{money(option.salePrice ?? option.price)}</strong>
              {enabled ? t("সঠিক সময় ও অফার মূল্য দিলে এখানে প্রিভিউ দেখাবে।", "Enter valid dates and a price to preview this offer.") :
                t("ক্যাম্পেইন বন্ধ থাকলে পণ্যের আগের দাম থাকবে।", "When disabled, the original selling price applies.")}
            </div>}
          {enabled && validDates && <p className="text-xs text-slate-500">
            {t("অফার চলাকালীন নমুনা", "Preview time")} · {new Date(previewAt).toLocaleString(language === "bn" ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka" })}
          </p>}
          {enabled && validPrice(previewPrice, option) && <div className="flex justify-between border-t border-slate-100 pt-3 text-sm">
            <span>{t("মেয়াদ শেষে দাম", "Price after expiry")}</span>
            <strong>{money(expiry === "regular" ? option.price : option.salePrice ?? option.price)}</strong>
          </div>}
        </div>
      </aside>
    </form>
  );
}

function Campaigns() {
  const { t } = useLanguage();
  const router = useRouter();
  const selected = useSearchParams().get("product");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => { setTerm(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [search]);
  const list = useQuery({
    queryKey: ["campaign-products", term, page],
    queryFn: () => getProducts({ q: term, page, limit: pageSize }),
  });
  const products = list.data?.data ?? [];
  const detail = useQuery({
    queryKey: ["campaign-editor", selected],
    queryFn: () => getAdminProduct(encodeURIComponent(selected)),
    enabled: Boolean(selected), refetchOnWindowFocus: false, staleTime: 0, gcTime: 0,
  });
  const product = detail.data?.data;
  const pages = Math.max(1, Math.ceil((list.data?.meta?.total ?? 0) / pageSize));
  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-10 text-slate-900">
      <div className="flex items-center gap-3">
        <div className="rounded-2xl bg-green-100 p-3 text-green-900"><Megaphone className="size-6"/></div>
        <div>
          <h1 className="text-2xl font-extrabold text-green-950">{product?.campaign ? t("ক্যাম্পেইন সম্পাদনা", "Edit campaign") : t("পণ্যের ক্যাম্পেইন", "Product campaigns")}</h1>
          <p className="text-sm text-slate-600">{t("প্রতিটি পণ্যের জন্য আলাদা সময় ও অফার নির্ধারণ করুন।", "Choose a product to schedule its offer.")}</p>
        </div>
      </div>
      <div className={card + " flex flex-wrap items-center gap-3 p-4"}>
        <label className="relative min-w-0 flex-1 basis-52">
          <Search className="absolute top-3 left-3 size-4 text-slate-500"/>
          <input type="search" value={search} onChange={e => setSearch(e.target.value)} className={field + " pl-9"} placeholder={t("পণ্যের নাম খুঁজুন", "Search products")} aria-label={t("পণ্য খুঁজুন", "Search products")} />
        </label>
        <label className="flex min-w-0 flex-2 basis-72 items-center gap-3 text-sm font-bold">
          {t("পণ্য", "Product")}
          <select value={selected || ""} className={field} onChange={e => router.replace("/admin/campaigns?product=" + encodeURIComponent(e.target.value), { scroll: false })}>
            <option value="" disabled>{list.isLoading ? "…" : t("পণ্য বাছুন", "Select a product")}</option>
            {selected && !products.some(p => p.id === selected) && <option value={selected}>{product?.name ?? "…"}</option>}
            {products.map(p => <option key={p.id} value={p.id}>{p.campaign?.enabled ? "⚡ " : ""}{p.name}</option>)}
          </select>
        </label>
        {pages > 1 && <div className="flex items-center gap-2 text-sm">
          <button type="button" aria-label={t("আগের পাতা", "Previous")} disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft className="size-4"/></button>
          {page}/{pages}
          <button type="button" aria-label={t("পরের পাতা", "Next")} disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight className="size-4"/></button>
        </div>}
      </div>
      {(list.isError || detail.isError) && <button className="text-sm font-bold text-red-700" onClick={() => { list.refetch(); if (selected) detail.refetch(); }}>{t("লোড হয়নি। আবার চেষ্টা করুন।", "Could not load. Retry.")}</button>}
      {detail.isLoading ? spinner : product ? <CampaignEditor key={product.id + product.updatedAt} product={product} /> :
        <div className={card + " flex items-center justify-center gap-2 p-12 text-center text-slate-600"}>
          <Zap className="size-5 shrink-0 text-amber-500"/>
          {term && !products.length ? t("কোনো পণ্য পাওয়া যায়নি", "No matching products") : t("শুরু করতে উপরের তালিকা থেকে পণ্য বাছুন।", "Choose a product above to start.")}
        </div>}
    </div>
  );
}

export default function CampaignsPage() {
  return <Suspense fallback={spinner}><Campaigns /></Suspense>;
}
