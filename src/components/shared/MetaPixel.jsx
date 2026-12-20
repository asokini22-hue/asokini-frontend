"use client";

import { useLayoutEffect } from "react";
import Script from "next/script";
import { flushFailedEvents } from "@/lib/trackingQueue";
import { usePathname } from "next/navigation";
import { FB_PIXEL_ID, configurePixels } from "@/lib/fbpixel";

export default function MetaPixel({ settings }) {
  const pathname = usePathname();
  const configuredId = String(settings?.pixelId || FB_PIXEL_ID || "").trim();
  const enabled = settings?.pixelEnabled !== false && /^\d+$/.test(configuredId);
  const pixelId = enabled && pathname && !pathname.startsWith("/admin") ? configuredId : null;
  const secondId = String(settings?.pixel2Id || "").trim();
  const pixel2Id = settings?.pixel2Enabled && pathname && !pathname.startsWith("/admin") && /^\d+$/.test(secondId)
    ? secondId : null;

  useLayoutEffect(() => {
    configurePixels([pixelId, pixel2Id]);
    return () => configurePixels([]);
  }, [pixelId, pixel2Id]);

  if (!pixelId && !pixel2Id) return null;

  return (
    <Script
      id="meta-pixel-base"
      src="https://connect.facebook.net/en_US/fbevents.js"
      strategy="afterInteractive"
      onReady={flushFailedEvents}
    />
  );
}
