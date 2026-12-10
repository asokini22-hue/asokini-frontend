"use client";

import dynamic from "next/dynamic";
import FloatingChatButtons from "./FloatingChatButtons";
import MetaPixel from "./MetaPixel";

const CartDrawer = dynamic(() => import("@/components/shop/CartDrawer"), {
  ssr: false,
});

const RecentSalesPopup = dynamic(() => import("./RecentSalesPopup"), {
  ssr: false,
});

export default function ShopClientExtras({ settings }) {
  return (
    <>
      <CartDrawer />
      <RecentSalesPopup settings={settings} />
      <FloatingChatButtons settings={settings} placement="shop" />
      <MetaPixel settings={settings} />
    </>
  );
}
