export async function fetchProduct(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) {
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    }
    try {
      const response = await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (response.status === 404) return { status: "missing" };
      if (response.ok) {
        const product = (await response.json())?.data;
        if (!product?.name) throw new Error("Invalid product response");
        return { status: "found", product };
      }
      console.warn("Product lookup failed", url, response.status);
      if (response.status < 500 && response.status !== 408) break;
    } catch (error) {
      console.warn("Product lookup failed", url, error.name);
    }
  }
  return { status: "unavailable" };
}
