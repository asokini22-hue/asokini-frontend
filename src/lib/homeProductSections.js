export const HOME_PRODUCT_SECTIONS = [
  {
    key: "flashSale",
    tag: "homepage-flash-sale",
    label: "ফ্ল্যাশ সেল",
    labelEn: "Flash Sale",
  },
  {
    key: "hotProducts",
    tag: "homepage-hot-products",
    label: "হট প্রোডাক্ট",
    labelEn: "Hot Products",
  },
  {
    key: "todaysPicks",
    tag: "homepage-todays-picks",
    label: "আজকের পছন্দ",
    labelEn: "Today’s Picks",
  },
];

export function isHomeSectionTag(tag) {
  return HOME_PRODUCT_SECTIONS.some((section) => section.tag === tag);
}
