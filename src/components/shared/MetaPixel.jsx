"use client";

import { Suspense, useEffect, useLayoutEffect, useRef } from "react";
import Script from "next/script";
import { flushFailedEvents } from "@/lib/trackingQueue";
import { usePathname, useSearchParams } from "next/navigation";
import { FB_PIXEL_ID, configurePixels, trackMeta } from "@/lib/fbpixel";
import { useSettings } from "@/hooks/useSettings";

function RoutePageView() {
  const pathname = usePathname();
  const query = useSearchParams();
  const lastRoute = useRef(null);
  useEffect(() => {
    const route = `${pathname}?${query}`;
    if (lastRoute.current === route) return;
    lastRoute.current = route;
    trackMeta("PageView");
  }, [pathname, query]);
  return null;
}

export default function MetaPixel({ settings: initialSettings }) {
  const { data } = useSettings();
  const settings = data?.data ?? initialSettings;
  const pathname = usePathname();
  const configuredId = String(settings?.pixelId || FB_PIXEL_ID || "").trim();
  const enabled = settings?.pixelEnabled !== false && /^\d+$/.test(configuredId);
  const pixelId = enabled && pathname && !pathname.startsWith("/admin") ? configuredId : null;
  const secondId = String(settings?.pixel2Id || "").trim();
  const pixel2Id = settings?.pixel2Enabled && pathname && !pathname.startsWith("/admin") && /^\d+$/.test(secondId)
    ? secondId : null;

  // The shop layout supplies a default object when the settings API is unavailable.
  const ready = Boolean(pathname && !pathname.startsWith("/admin") &&
    (typeof settings?.pixelEnabled === "boolean" || typeof settings?.pixel2Enabled === "boolean"));
  useLayoutEffect(() => {
    configurePixels([pixelId, pixel2Id], ready);
    flushFailedEvents();
    return () => configurePixels([], false);
  }, [pixelId, pixel2Id, ready]);

  if (!pixelId && !pixel2Id) return null;

  return (
    <>
      <Suspense fallback={null}>
        <RoutePageView key={`${pixelId}:${pixel2Id}`} />
      </Suspense>
      <Script
        id="meta-pixel-base"
        src="https://connect.facebook.net/en_US/fbevents.js"
        strategy="afterInteractive"
        onReady={flushFailedEvents}
      />
    </>
  );
}
