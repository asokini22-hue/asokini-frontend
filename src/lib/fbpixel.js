export const FB_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;

const initializedPixels = new Set();
let activePixelId = null;

export function configurePixel(pixelId) {
  activePixelId = pixelId;
  if (!pixelId || initializedPixels.has(pixelId)) return;

  if (!window.fbq) {
    function fbq() {
      if (fbq.callMethod) {
        fbq.callMethod.apply(fbq, arguments);
      } else {
        fbq.queue.push(arguments);
      }
    }

    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    fbq.queue = [];
    window.fbq = fbq;
    window._fbq ||= fbq;
  }

  // The app sends one PageView per route change.
  window.fbq.disablePushState = true;
  // Checkout events are sent explicitly after the order API succeeds.
  window.fbq("set", "autoConfig", false, pixelId);
  window.fbq("init", pixelId);
  initializedPixels.add(pixelId);
}

export function generateEventId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function trackEvent(name, options = {}, eventId = null) {
  if (typeof window === "undefined" || !activePixelId) return;

  const id = eventId || generateEventId();
  try {
    window.fbq?.("trackSingle", activePixelId, name, options, { eventID: id });
  } catch {
    // A blocked or broken browser pixel must not interrupt checkout.
  }

  // The order API sends Purchase from the saved order and controls its timing.
  if (name === "Purchase") return;

  void fetch("/api/meta/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      id,
      pathname: window.location.pathname,
      details: options,
    }),
    keepalive: true,
  }).catch(() => {});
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
