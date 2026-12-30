const labels = {
  in_review: "যাচাই চলছে", pending: "অপেক্ষমাণ", assigned: "অ্যাসাইন করা হয়েছে",
  rider_assigned: "রাইডার অ্যাসাইন হয়েছে", in_transit: "পথে", out_for_delivery: "ডেলিভারির পথে",
  picked_up: "পার্সেল সংগ্রহ করা হয়েছে", at_hub: "হাবে পৌঁছেছে",
  delivered: "ডেলিভারি সম্পন্ন", delivered_approval_pending: "ডেলিভারি অনুমোদনের অপেক্ষায়",
  cancelled: "বাতিল", cancelled_approval_pending: "বাতিলের অনুমোদন বাকি",
  partial_delivered: "আংশিক ডেলিভারি", partial_delivered_approval_pending: "আংশিক ডেলিভারির অনুমোদন বাকি",
  hold: "স্থগিত", returned: "ফেরত", unknown: "স্ট্যাটাস অজানা",
  unknown_approval_pending: "স্ট্যাটাস যাচাই বাকি", exceptional: "কুরিয়ারের সহায়তা প্রয়োজন",
};

export function courierBadge(state) {
  const englishLabel = state.replaceAll("_", " ").replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  let className = "bg-sky-100 text-sky-800";
  if (state === "delivered") className = "bg-emerald-100 text-emerald-800";
  else if (["cancelled", "returned", "exceptional"].includes(state)) className = "bg-red-100 text-red-800";
  else if (["in_review", "hold", "unknown"].includes(state) || state.endsWith("pending")) className = "bg-amber-100 text-amber-900";
  return { label: Object.hasOwn(labels, state) ? labels[state] : englishLabel, englishLabel, className };
}
