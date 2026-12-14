"use client";

import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { getProducts, getProductBySlug } from "@/services/product.service";
import { getCategoryTree } from "@/services/category.service";

const freshProductQuery = {
  staleTime: 0,
  gcTime: 0,
  refetchOnWindowFocus: true,
};

// সাধারণ ফিল্টার ও পেজিনেশন প্রোডাক্ট হুক
export function useProducts(filters = {}) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: () => getProducts({ limit: 16, ...filters }),
    ...freshProductQuery,
  });
}

// "আরো পণ্য দেখুন" বাটনের জন্য ইনফিনিট লোড হুক
export function useInfiniteProducts(filters = {}) {
  return useInfiniteQuery({
    queryKey: ["products-infinite", filters],
    queryFn: ({ pageParam = 1 }) =>
      getProducts({ limit: 16, ...filters, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const meta = lastPage?.meta;
      if (!meta) return undefined;
      const totalPages = Math.ceil(meta.total / meta.limit);
      return meta.page < totalPages ? meta.page + 1 : undefined;
    },
    ...freshProductQuery,
  });
}

export function useProductDetail(slug) {
  return useQuery({
    queryKey: ["product", slug],
    queryFn: () => getProductBySlug(slug),
    enabled: !!slug,
    ...freshProductQuery,
  });
}

export function useCategoryTree() {
  return useQuery({
    queryKey: ["categories-tree"],
    queryFn: getCategoryTree,
    staleTime: 5 * 60 * 1000,
  });
}
