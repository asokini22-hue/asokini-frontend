import apiClient from "./apiClient";

// নির্দিষ্ট প্রোডাক্টের রিভিউ আনা
export const getProductReviews = (productId) =>
  apiClient.get(`/reviews/product/${productId}`);

function extractReviewList(response) {
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response)) return response;
  return [];
}

// বিদ্যমান প্রতি-পণ্যের review endpoint থেকে homepage-এর approved review সংগ্রহ
export const getHomepageReviews = async (products = []) => {
  const results = await Promise.allSettled(
    products.map(async (product) => {
      const response = await getProductReviews(product.id);
      return extractReviewList(response)
        .filter((review) => review.isApproved !== false)
        .map((review) => ({
          ...review,
          product: review.product || {
            name: product.name,
            slug: product.slug,
          },
        }));
    })
  );
  const successfulResults = results.filter(
    (result) => result.status === "fulfilled"
  );

  if (results.length > 0 && successfulResults.length === 0) {
    throw results[0].reason;
  }

  return {
    data: successfulResults
      .flatMap((result) => result.value)
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0).getTime() -
          new Date(a.createdAt || 0).getTime()
      ),
  };
};

// নতুন কাস্টমার রিভিউ সাবমিট করা
export const createProductReview = (payload) =>
  apiClient.post("/reviews", payload);