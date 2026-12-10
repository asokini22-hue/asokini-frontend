import { notFound } from "next/navigation";
import { getPageBySlugServer } from "@/services/category.service";
import { sanitizeHtml } from "@/lib/sanitize";

export async function generateMetadata({ params }) {
  const { pageSlug } = await params;
  const page = await getPageBySlugServer(pageSlug);

  if (!page) {
    return { title: "পেজ পাওয়া যায়নি" };
  }

  return {
    title: page.title,
  };
}

export default async function CustomCmsPage({ params }) {
  const { pageSlug } = await params;
  const page = await getPageBySlugServer(pageSlug);

  if (!page || page.isPublished === false) {
    notFound();
  }

  const safeHtml = sanitizeHtml(page.content);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <article className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-10 shadow-xs">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 pb-4 mb-6 border-b border-gray-100">
          {page.title}
        </h1>
        <div
          className="space-y-4 text-sm sm:text-base text-gray-700 leading-relaxed [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-gray-900 [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-orange-600 [&_a]:underline"
          dangerouslySetInnerHTML={{ __html: safeHtml }}
        />
      </article>
    </div>
  );
}