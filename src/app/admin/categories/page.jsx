"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2, X, FolderTree } from "lucide-react";
import { getCategories } from "@/services/category.service";
import {
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
} from "@/services/admin.service";
import { toBanglaDigits } from "@/lib/utils";
import { useLanguage } from "@/components/shared/LanguageProvider";

const INITIAL_FORM = {
  name: "",
  slug: "",
  parentId: "",
  serialOrder: 0,
  isActive: true,
  seoTitle: "",
  seoDesc: "",
};

function makeSlug(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const { t, language } = useLanguage();
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: getCategories,
  });

  const categories = Array.isArray(data?.data) ? data.data : [];
  const parentOptions = categories.filter((c) => !c.parentId && c.id !== editingId);

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId
        ? updateAdminCategory(editingId, payload)
        : createAdminCategory(payload),
    onSuccess: () => {
      toast.success(
        editingId
          ? t("ক্যাটাগরি আপডেট হয়েছে!", "Category updated!")
          : t("নতুন ক্যাটাগরি তৈরি হয়েছে!", "Category created!")
      );
      setForm(INITIAL_FORM);
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      queryClient.invalidateQueries({ queryKey: ["categories-tree"] });
    },
    onError: (err) => toast.error(err?.message || t("ক্যাটাগরি সেভ করতে সমস্যা হয়েছে।", "Could not save category.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminCategory(id),
    onSuccess: () => {
      toast.success(t("ক্যাটাগরি ডিলিট করা হয়েছে।", "Category deleted."));
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      queryClient.invalidateQueries({ queryKey: ["categories-tree"] });
    },
    onError: (err) =>
      toast.error(err?.message || t("এই ক্যাটাগরিতে পণ্য থাকায় ডিলিট করা যাচ্ছে না।", "Cannot delete a category that contains products.")),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error(t("ক্যাটাগরির নাম এবং স্লাগ বাধ্যতামূলক।", "Category name and slug are required."));
      return;
    }
    saveMutation.mutate({
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      parentId: form.parentId || null,
      serialOrder: Number(form.serialOrder) || 0,
      isActive: Boolean(form.isActive),
      seoTitle: form.seoTitle.trim() || null,
      seoDesc: form.seoDesc.trim() || null,
    });
  };

  const handleEdit = (cat) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name || "",
      slug: cat.slug || "",
      parentId: cat.parentId || "",
      serialOrder: cat.serialOrder ?? 0,
      isActive: cat.isActive !== false,
      seoTitle: cat.seoTitle || "",
      seoDesc: cat.seoDesc || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (cat) => {
    if (!window.confirm(t(`"${cat.name}" ক্যাটাগরিটি ডিলিট করতে চান?`, `Delete category "${cat.name}"?`))) return;
    deleteMutation.mutate(cat.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {t("ক্যাটাগরি ম্যানেজমেন্ট", "Category management")}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {t("প্যারেন্ট ও সাব-ক্যাটাগরি তৈরি, সিরিয়াল সাজানো এবং SEO মেটা সেট করুন", "Create parent and subcategories, set their order, and configure SEO metadata.")}
          </p>
        </div>
        <Link
          href="/admin/products"
          className="rounded-xl bg-orange-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-orange-700"
        >
          {t("সব পণ্যের অফার সাজান", "Manage all product deals")}
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* বাম পাশে ফর্ম */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-3.5"
        >
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <h2 className="font-bold text-gray-900 text-sm sm:text-base">
              {editingId ? t("ক্যাটাগরি এডিট করুন", "Edit category") : t("নতুন ক্যাটাগরি যোগ করুন", "Add category")}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(INITIAL_FORM);
                }}
                className="text-xs text-gray-500 hover:text-red-600 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> {t("বাতিল", "Cancel")}
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("ক্যাটাগরির নাম", "Category name")} *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name,
                  slug: editingId ? prev.slug : makeSlug(name) || prev.slug,
                }));
              }}
              placeholder={t("যেমন: কিচেন গ্যাজেট", "e.g. Kitchen gadgets")}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("URL স্লাগ (ইংরেজিতে)", "URL slug (English)")} *
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: makeSlug(e.target.value) })}
              placeholder="kitchen-gadgets"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {t("প্যারেন্ট ক্যাটাগরি", "Parent category")}
              </label>
              <select
                value={form.parentId}
                onChange={(e) => setForm({ ...form, parentId: e.target.value })}
                className="w-full h-10 px-2.5 rounded-xl border border-gray-300 bg-white text-sm focus:outline-none focus:border-orange-500"
              >
                <option value="">{t("মূল ক্যাটাগরি (Parent)", "Root category")}</option>
                {parentOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                {t("সিরিয়াল অর্ডার", "Display order")}
              </label>
              <input
                type="number"
                value={form.serialOrder}
                onChange={(e) => setForm({ ...form, serialOrder: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("SEO টাইটেল (ঐচ্ছিক)", "SEO title (optional)")}
            </label>
            <input
              type="text"
              value={form.seoTitle}
              onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
              placeholder={t("সেরা কিচেন গ্যাজেট কিনুন", "Shop the best kitchen gadgets")}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("SEO ডেসক্রিপশন (ঐচ্ছিক)", "SEO description (optional)")}
            </label>
            <textarea
              rows={2}
              value={form.seoDesc}
              onChange={(e) => setForm({ ...form, seoDesc: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500 resize-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="accent-orange-600"
            />
            <span>{t("অ্যাক্টিভ রাখুন (স্টোরে দেখাবে)", "Keep active (visible in store)")}</span>
          </label>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="w-full h-10 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-1.5 transition-colors"
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{editingId ? t("আপডেট করুন", "Update") : t("ক্যাটাগরি যোগ করুন", "Add category")}</span>
          </button>
        </form>

        {/* ডান পাশে তালিকা */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-orange-600" />
            <h2 className="font-bold text-gray-900 text-sm">
              {t("সব ক্যাটাগরি", "All categories")} (
              {language === "en" ? categories.length : toBanglaDigits(categories.length)})
            </h2>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-sm text-gray-400">{t("লোড হচ্ছে...", "Loading...")}</div>
          ) : categories.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              {t("এখনো কোনো ক্যাটাগরি তৈরি করা হয়নি।", "No categories have been created yet.")}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs text-gray-500">
                  <tr>
                    <th className="px-4 py-3">{t("নাম ও স্লাগ", "Name and slug")}</th>
                    <th className="px-4 py-3">{t("সিরিয়াল", "Order")}</th>
                    <th className="px-4 py-3">{t("স্ট্যাটাস", "Status")}</th>
                    <th className="px-4 py-3 text-right">{t("অ্যাকশন", "Actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-900">
                          {cat.parentId ? "↳ " : ""}
                          {cat.name}
                        </p>
                        <p className="text-xs text-gray-400">/{cat.slug}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-700">
                        {language === "en" ? cat.serialOrder ?? 0 : toBanglaDigits(cat.serialOrder ?? 0)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                            cat.isActive
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          {cat.isActive ? t("অ্যাক্টিভ", "Active") : t("বন্ধ", "Inactive")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <Link
                            href={{ pathname: "/admin/products", query: { category: cat.slug } }}
                            aria-label={`${t("এই ক্যাটাগরির পণ্যের অফার সাজান", "Manage product deals for")} ${cat.name}`}
                            className="rounded-lg border border-orange-200 bg-orange-50 px-2 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                          >
                            {t("পণ্যের অফার সাজান", "Manage product deals")}
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleEdit(cat)}
                            className="p-1.5 rounded-lg text-gray-600 hover:bg-orange-50 hover:text-orange-600"
                            title={t("এডিট", "Edit")}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cat)}
                            disabled={deleteMutation.isPending}
                            className="p-1.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
                            title={t("ডিলিট", "Delete")}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
