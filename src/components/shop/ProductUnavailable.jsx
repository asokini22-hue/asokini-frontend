"use client";

export default function ProductUnavailable() {
  return (
    <section className="mx-auto max-w-md px-6 py-20 text-center">
      <h1 className="text-xl font-bold text-gray-900">
        পণ্যের তথ্য এখন লোড করা যাচ্ছে না
      </h1>
      <p className="mt-3 text-gray-600">একটু পর আবার চেষ্টা করুন।</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-6 rounded-xl bg-orange-600 px-6 py-3 font-semibold text-white hover:bg-orange-700"
      >
        আবার চেষ্টা করুন
      </button>
    </section>
  );
}
