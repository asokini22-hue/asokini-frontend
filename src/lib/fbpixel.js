import { dispatchTracking, setQueuePixels } from "@/lib/trackingQueue";

export const FB_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

const initializedPixels = new Set();
let settingsReady = false;
let activePixels = new Set();

function hasPixelInitialization(fbq, pixelId) {
  // An existing GTM Pixel may still be queued when the shop hydrates.
  if (Array.isArray(fbq.queue) && fbq.queue.some(
    (command) => command?.[0] === "init" && String(command[1]) === pixelId
  )) {
    return true;
  }

  try {
    return fbq.getState?.()?.pixels?.some((pixel) => String(pixel?.id ?? pixel) === pixelId) ?? false;
  } catch {
    return false;
  }
}

export function configurePixels(ids, ready = true) {
  settingsReady = ready;
  activePixels = new Set(ids.filter(Boolean));
  setQueuePixels(activePixels, ready);
  activePixels.forEach(initializePixel);
}

function initializePixel(pixelId) {
  if (!pixelId || initializedPixels.has(pixelId)) return;

  if (!window.fbq) {
    function fbq(...args) {
      if (fbq.callMethod) {
        fbq.callMethod.apply(fbq, args);
      } else {
        fbq.queue.push(args);
      }
    }

    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    window.fbq = fbq;
    window._fbq ||= fbq;
  }

  // Keep Meta's automatic navigation and form tracking off.
  window.fbq.disablePushState = true;
  // Checkout events are sent explicitly after the order API succeeds.
  window.fbq("set", "autoConfig", false, pixelId);
  if (!hasPixelInitialization(window.fbq, pixelId)) {
    window.fbq("init", pixelId);
  }
  initializedPixels.add(pixelId);
}

export function generateEventId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function trackMeta(eventName, details = {}, eventId = generateEventId()) {
  if (typeof window === "undefined" || !eventId) return;

  if (!settingsReady && ["Purchase", "InitiateCheckout"].includes(eventName)) {
    dispatchTracking({ type: "meta", pendingPixels: true, eventName, details, eventId });
    return;
  }
  for (const pixelId of activePixels) {
    dispatchTracking({ type: "meta", pixelId, eventName, details, eventId });
  }
}

export function trackPurchase(details, eventId) {
  if (eventId) trackMeta("Purchase", details, eventId);
}

// ব্রাউজার থেকে Meta-র _fbp ও _fbc কুকি পড়া (চেকআউটে ব্যাকএন্ডে পাঠানোর জন্য)
export function getMetaCookies() {
  if (typeof document === "undefined") return { fbp: "", fbc: "" };

  const getCookie = (name) => {
    const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
    if (!match) return "";
    try {
      return decodeURIComponent(match[2]);
    } catch {
      return "";
    }
  };

  return {
    fbp: getCookie("_fbp"),
    fbc: getCookie("_fbc"),
  };
}
