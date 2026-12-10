import Link from "next/link";
import { getPageBySlugServer } from "@/services/category.service";

export default async function CustomPageView({ slug, fallbackTitle }) {
  const page = await getPageBySlugServer(slug);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 shadow-xs space-y-6">
        <div className="border-b border-gray-100 pb-4">
          <nav className="text-xs text-gray-500 mb-2 flex items-center gap-1.5">
            <Link href="/" className="hover:text-orange-600">
              হোম
            </Link>
            <span>/</span>
            <span className="text-gray-800 font-medium">
              {page?.title || fallbackTitle}
            </span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {page?.title || fallbackTitle}
          </h1>
        </div>

        {page?.content ? (
          <div
            className="prose prose-sm sm:prose-base max-w-none text-gray-700 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: page.content }}
          />
        ) : (
          <p className="text-sm text-gray-500 py-6">
            এই পেজের তথ্য এখনো অ্যাডমিন প্যানেল থেকে যুক্ত করা হয়নি।
          </p>
        )}
      </div>
    </div>
  );
}