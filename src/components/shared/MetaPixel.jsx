"use client";

import { useLayoutEffect, useRef } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { FB_PIXEL_ID, configurePixel, trackEvent } from "@/lib/fbpixel";

export default function MetaPixel({ settings }) {
  const pathname = usePathname();
  const lastPageView = useRef(null);
  const configuredId = String(settings?.pixelId || FB_PIXEL_ID || "").trim();
  const enabled = settings?.pixelEnabled !== false && /^\d+$/.test(configuredId);
  const pixelId = enabled && pathname && !pathname.startsWith("/admin") ? configuredId : null;

  // Queue the first PageView before product and checkout effects run.
  useLayoutEffect(() => {
    configurePixel(pixelId);
    if (!pixelId) {
      lastPageView.current = null;
      return;
    }

    const pageKey = `${pixelId}:${pathname}`;
    if (lastPageView.current !== pageKey) {
      trackEvent("PageView");
      lastPageView.current = pageKey;
    }

    return () => configurePixel(null);
  }, [pathname, pixelId]);

  if (!pixelId) return null;

  return (
    <Script
      id="meta-pixel-base"
      src="https://connect.facebook.net/en_US/fbevents.js"
      strategy="afterInteractive"
    />
  );
}
