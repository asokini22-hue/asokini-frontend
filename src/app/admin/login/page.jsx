"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Lock, Mail, Loader2, ShieldCheck } from "lucide-react";
import { adminLogin } from "@/services/admin.service";
import { useLanguage } from "@/components/shared/LanguageProvider";

const loginSchema = z.object({
  email: z.string().trim().email("সঠিক ইমেইল ঠিকানা দিন"),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
});

export default function AdminLoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values) => {
    setLoading(true);
    try {
      await adminLogin(values);
      await queryClient.invalidateQueries({ queryKey: ["admin-me"] });
      toast.success(t("অ্যাডমিন প্যানেলে স্বাগতম!", "Welcome to the admin panel!"));
      router.replace("/admin/dashboard");
    } catch (error) {
      toast.error(error?.message || t("ইমেইল বা পাসওয়ার্ড সঠিক নয়।", "Incorrect email or password."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t("asokini অ্যাডমিন লগইন", "asokini Admin Login")}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {t(
              "স্টোর ম্যানেজ করতে আপনার অ্যাডমিন অ্যাকাউন্টে লগইন করুন",
              "Sign in to your admin account to manage the store."
            )}
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("ইমেইল", "Email")}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                placeholder="admin@asokini.com"
                {...register("email")}
                className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>
            {errors.email && (
              <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {t("পাসওয়ার্ড", "Password")}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                placeholder="••••••••"
                {...register("password")}
                className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>
            {errors.password && (
              <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors mt-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {loading
                ? t("যাচাই হচ্ছে...", "Checking...")
                : t("লগইন করুন", "Log in")}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}