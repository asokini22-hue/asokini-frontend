function ProductTileSkeleton() {
  return (
    <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-3">
      <div className="aspect-square animate-pulse rounded-xl bg-gray-200" />
      <div className="h-4 w-4/5 animate-pulse rounded bg-gray-200" />
      <div className="h-4 w-2/5 animate-pulse rounded bg-gray-200" />
      <div className="h-10 animate-pulse rounded-xl bg-gray-200" />
    </div>
  );
}

export default function RouteLoadingSkeleton({ variant = "listing" }) {
  return (
    <main
      className="mx-auto min-h-[65vh] max-w-7xl space-y-6 px-3 py-6 sm:px-6 sm:py-8"
      aria-busy="true"
    >
      <span className="sr-only" role="status">
        পেজ লোড হচ্ছে...
      </span>

      {variant === "product" ? (
        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-6 lg:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-xl bg-gray-200" />
          <div className="space-y-5 py-2">
            <div className="h-5 w-1/3 animate-pulse rounded bg-gray-200" />
            <div className="h-8 w-4/5 animate-pulse rounded bg-gray-200" />
            <div className="h-8 w-2/5 animate-pulse rounded bg-gray-200" />
            <div className="space-y-2">
              <div className="h-4 animate-pulse rounded bg-gray-200" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-gray-200" />
            </div>
            <div className="h-12 animate-pulse rounded-xl bg-gray-200" />
            <div className="h-12 animate-pulse rounded-xl bg-gray-200" />
            <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            <div className="h-7 w-48 animate-pulse rounded bg-gray-200" />
            <div className="h-4 w-64 max-w-full animate-pulse rounded bg-gray-200" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
            {Array.from({ length: 10 }, (_, index) => (
              <ProductTileSkeleton key={index} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
