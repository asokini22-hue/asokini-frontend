"use client";

import { useLayoutEffect } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { FB_PIXEL_ID, configurePixel } from "@/lib/fbpixel";

export default function MetaPixel({ settings }) {
  const pathname = usePathname();
  const configuredId = String(settings?.pixelId || FB_PIXEL_ID || "").trim();
  const enabled = settings?.pixelEnabled !== false && /^\d+$/.test(configuredId);
  const pixelId = enabled && pathname && !pathname.startsWith("/admin") ? configuredId : null;

  useLayoutEffect(() => {
    configurePixel(pixelId);
    return () => configurePixel(null);
  }, [pixelId]);

  if (!pixelId) return null;

  return (
    <Script
      id="meta-pixel-base"
      src="https://connect.facebook.net/en_US/fbevents.js"
      strategy="afterInteractive"
    />
  );
}
