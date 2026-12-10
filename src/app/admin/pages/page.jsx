"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Loader2, X, FileText } from "lucide-react";
import apiClient from "@/services/apiClient";
import {
  createAdminPage,
  updateAdminPage,
  deleteAdminPage,
} from "@/services/admin.service";
import { useLanguage } from "@/components/shared/LanguageProvider";

// ডকুমেন্টেশন §৮(খ) অনুযায়ী TiptapEditor ডাইনামিক (ssr: false)
const TiptapEditor = dynamic(() => import("@/components/admin/TiptapEditor"), {
  ssr: false,
  loading: () => (
    <div className="h-56 rounded-xl border border-gray-200 bg-gray-50 p-4 text-xs text-gray-400">
      রিচ টেক্সট এডিটর লোড হচ্ছে...
    </div>
  ),
});

// ডকুমেন্টেশন §৪(খ) অনুযায়ী নিষিদ্ধ (Reserved) স্লাগ
const RESERVED_SLUGS = [
  "products",
  "category",
  "checkout",
  "order-success",
  "track-order",
  "admin",
  "p",
  "api",
];

const INITIAL_FORM = {
  title: "",
  slug: "",
  content: "",
  isPublished: true,
};

export default function AdminPagesPage() {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-pages"],
    queryFn: () => apiClient.get("/admin/pages"),
  });

  const pages = Array.isArray(data?.data) ? data.data : [];

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingId ? updateAdminPage(editingId, payload) : createAdminPage(payload),
    onSuccess: () => {
      toast.success(
        editingId ? t("পেজ আপডেট হয়েছে!", "Page updated!") : t("নতুন পেজ তৈরি হয়েছে!", "Page created!")
      );
      setForm(INITIAL_FORM);
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ["admin-pages"] });
    },
    onError: (err) => toast.error(err?.message || t("পেজ সেভ করতে সমস্যা হয়েছে।", "Could not save page.")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteAdminPage(id),
    onSuccess: () => {
      toast.success(t("পেজ ডিলিট করা হয়েছে।", "Page deleted."));
      queryClient.invalidateQueries({ queryKey: ["admin-pages"] });
    },
    onError: (err) => toast.error(err?.message || t("ডিলিট করতে সমস্যা হয়েছে।", "Could not delete the page.")),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanSlug = form.slug.trim().toLowerCase();

    if (!form.title.trim() || !cleanSlug) {
      toast.error(t("পেজের শিরোনাম ও স্লাগ দিন।", "Enter a page title and slug."));
      return;
    }

    if (RESERVED_SLUGS.includes(cleanSlug)) {
      toast.error(t(`"${cleanSlug}" সিস্টেমের রিজার্ভড স্লাগ—অন্য স্লাগ দিন।`, `"${cleanSlug}" is reserved by the system. Choose another slug.`));
      return;
    }

    saveMutation.mutate({
      title: form.title.trim(),
      slug: cleanSlug,
      content: form.content,
      isPublished: Boolean(form.isPublished),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          {t("কাস্টম পেজ (Privacy Policy, Terms)", "Custom pages (privacy policy, terms)")}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
          {t("যেমন:", "Examples:")} <code>privacy-policy</code>, <code>terms</code>, <code>return-policy</code>
        </p>
      </div>

      {/* পেজ ফর্ম */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center justify-between pb-2 border-b border-gray-100">
          <h2 className="font-bold text-gray-900 text-sm sm:text-base">
            {editingId ? t("পেজ এডিট করুন", "Edit page") : t("নতুন পেজ তৈরি করুন", "Create page")}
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("পেজের শিরোনাম", "Page title")} *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={t("প্রাইভেসি পলিসি", "Privacy policy")}
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("URL স্লাগ", "URL slug")} *
            </label>
            <input
              type="text"
              required
              value={form.slug}
              onChange={(e) =>
                setForm({
                  ...form,
                  slug: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, ""),
                })
              }
              placeholder="privacy-policy"
              className="w-full h-10 px-3 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            {t("পেজের কন্টেন্ট", "Page content")}
          </label>
          <TiptapEditor
            value={form.content}
            onChange={(html) => setForm((prev) => ({ ...prev, content: html }))}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublished}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              className="accent-orange-600"
            />
            <span>{t("পাবলিশ করুন", "Publish page")}</span>
          </label>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white text-sm font-bold rounded-xl"
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{editingId ? t("পেজ আপডেট করুন", "Update page") : t("পেজ সেভ করুন", "Save page")}</span>
          </button>
        </div>
      </form>

      {/* পেজ লিস্ট */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center gap-2">
          <FileText className="w-4 h-4 text-orange-600" />
          <h2 className="font-bold text-gray-900 text-sm">{t("তৈরিকৃত পেজসমূহ", "Created pages")}</h2>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-gray-400">{t("লোড হচ্ছে...", "Loading...")}</div>
        ) : pages.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            {t("কোনো কাস্টম পেজ তৈরি করা হয়নি।", "No custom pages have been created.")}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {pages.map((p) => (
              <div
                key={p.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-gray-50/70"
              >
                <div>
                  <p className="font-semibold text-gray-900 text-sm">{p.title}</p>
                  <p className="text-xs text-gray-500">/{p.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                      p.isPublished
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {p.isPublished ? t("পাবলিশড", "Published") : t("ড্রাফট", "Draft")}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(p.id);
                      setForm({
                        title: p.title || "",
                        slug: p.slug || "",
                        content: p.content || "",
                        isPublished: p.isPublished !== false,
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="p-1.5 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t(`"${p.title}" পেজটি ডিলিট করতে চান?`, `Delete page "${p.title}"?`))) {
                        deleteMutation.mutate(p.id);
                      }
                    }}
                    className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}