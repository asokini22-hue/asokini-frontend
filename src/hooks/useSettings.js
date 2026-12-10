"use client";

import { useQuery } from "@tanstack/react-query";
import { getSettings, getBanners } from "@/services/category.service";
import { getLiveRecentOrders } from "@/services/order.service";

export function useSettings() {
  return useQuery({
    queryKey: ["site-settings"],
    queryFn: getSettings,
    staleTime: 5 * 60 * 1000,
  });
}

export function useBanners() {
  return useQuery({
    queryKey: ["banners"],
    queryFn: getBanners,
    staleTime: 5 * 60 * 1000,
  });
}

export function useLiveRecentOrders(enabled = true) {
  return useQuery({
    queryKey: ["live-recent-orders"],
    queryFn: getLiveRecentOrders,
    enabled,
    staleTime: 45 * 1000, // সার্ভারের ৩০-৬০ সেকেন্ড ক্যাশের সাথে সিঙ্ক
    refetchInterval: 60 * 1000,
  });
}