"use client";

import { useEffect, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { campaignProduct } from "@/lib/campaignPricing.cjs";
import { getProductBySlug } from "@/services/product.service";

// Initial HTML uses the price returned by the server. Wake at boundaries only.
// The banner handles its own seconds so the checkout form never ticks.
export function useCampaignTime(products) {
  const [now, setNow] = useState(null);
  const times = products.flatMap(p => p?.campaign?.enabled
    ? [Date.parse(p.campaign.startAt), Date.parse(p.campaign.endAt)] : []);
  const next = Math.min(...times.filter(time => now === null || time > now));
  const scheduled = times.length > 0;
  useEffect(() => {
    if (!scheduled) return;
    const refresh = () => setNow(Date.now());
    const timer = Number.isFinite(next)
      ? setTimeout(refresh, now === null ? 0 : Math.min(2147483647, Math.max(1, next - Date.now())))
      : null;
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [scheduled, next, now]);
  return now;
}

export function useCampaignProduct(product) {
  const now = useCampaignTime([product]);
  return now === null ? product : campaignProduct(product, now);
}

export function usePricedItems(items, enabled = true) {
  const slugs = [...new Set(items.map(item => item.slug).filter(Boolean))];
  const queries = useQueries({
    queries: slugs.map(slug => ({
      queryKey: ["product", slug],
      queryFn: () => getProductBySlug(slug),
      enabled,
      staleTime: 0,
      gcTime: 0,
    })),
  });
  const products = queries.map(query => query.data?.data);
  const now = useCampaignTime(products);
  const priced = new Map(products.filter(Boolean).map(product =>
    [product.id, now === null ? product : campaignProduct(product, now)]));
  const orderItems = items.map(item => {
    const product = priced.get(item.productId);
    if (!product) return item;
    const option = item.variantId ? product.variants?.find(v => v.id === item.variantId) : product;
    const price = option?.salePrice ?? (item.variantId ? option?.price : option?.basePrice);
    return Number.isInteger(price) && price !== item.price ? { ...item, price } : item;
  });
  return { orderItems, queries };
}
