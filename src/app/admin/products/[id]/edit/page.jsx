"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { getAdminProduct } from "@/services/admin.service";
import ProductForm from "@/components/admin/ProductForm";

export default function AdminEditProductPage() {
  const { id } = useParams();

  const { data, isFetchedAfterMount, isError } = useQuery({
    queryKey: ["admin-product", id],
    queryFn: () => getAdminProduct(id),
    enabled: !!id,
    staleTime: 0,
    gcTime: 0,
  });

  if (!isFetchedAfterMount) {
    return (
      <div className="p-12 flex items-center justify-center gap-2 text-sm text-gray-500">
        <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
        <span>প্রোডাক্টের তথ্য লোড হচ্ছে...</span>
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-red-200 text-center text-sm text-red-600">
        প্রোডাক্টটি পাওয়া যায়নি অথবা লোড করতে সমস্যা হয়েছে।
      </div>
    );
  }

  return <ProductForm key={id} initialData={data.data} />;
}
