import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-10">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
          <SearchX className="h-8 w-8" />
        </div>
        <p className="text-sm font-bold tracking-widest text-orange-600">৪০৪</p>
        <h1 className="mt-2 text-2xl font-bold text-gray-900 sm:text-3xl">
          পেজটি খুঁজে পাওয়া যায়নি
        </h1>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          লিংকটি ভুল হতে পারে, অথবা পেজটি সরিয়ে ফেলা হয়েছে।
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-orange-600"
        >
          <ArrowLeft className="h-4 w-4" />
          হোমপেজে ফিরে যান
        </Link>
      </section>
    </main>
  );
}
