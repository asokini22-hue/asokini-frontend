export const GTM_ID = "GTM-T4WD5JW4";
const STORAGE_KEY = "asokini_failed_tracking_events";
const MAX_EVENTS = 50;
const MAX_EVENT_AGE_MS = 24 * 60 * 60 * 1000;

let pixelsReady = false;
let activePixels = new Set();
let fallback = null;

function readQueue() {
  if (typeof window === "undefined") return [];
  if (fallback !== null) return fallback;

  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeQueue(events) {
  // Slow or blocked GTM must not evict a pending Meta purchase.
  const boundedEvents = events.slice();
  while (boundedEvents.length > MAX_EVENTS) {
    const index = boundedEvents.findIndex((event) =>
      event?.type !== "meta_purchase" && event?.eventName !== "Purchase"
    );
    boundedEvents.splice(Math.max(0, index), 1);
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(boundedEvents));
    fallback = null;
  } catch {
    fallback = boundedEvents;
  }
}

export function setQueuePixels(ids, ready = true) {
  pixelsReady = ready;
  activePixels = ids;
}

function send(event) {
  try {
    if (window.navigator.onLine === false || window.location.pathname.startsWith("/admin")) return false;
    if (event.type === "meta" || event.type === "meta_purchase") {
      const name = event.type === "meta_purchase" ? "Purchase" : event.eventName;
      if (!activePixels.has(event.pixelId) || typeof window.fbq !== "function") return false;
      // The Pixel bootstrap buffers navigation events. Persist purchases until the SDK loads.
      if (name === "Purchase" && !window.fbq.callMethod) return false;
      window.fbq("trackSingle", event.pixelId, name, event.details, { eventID: event.eventId });
    } else {
      if (!window.google_tag_manager?.[GTM_ID]) return false;
      const { ecommerce, event_id = null } = event.payload;
      // The published GA4 tag reads eventModel; Meta reads ecommerce.
      window.dataLayer.push({ ecommerce: null, eventModel: null, event_id: null });
      window.dataLayer.push({ ...event.payload, eventModel: { ...ecommerce, event_id } });
    }
    return true;
  } catch {
    return false;
  }
}

export function dispatchTracking(event) {
  if (typeof window === "undefined") return;
  if (!send(event)) writeQueue([...readQueue(), { ...event, queuedAt: Date.now() }]);
}

export function getFailedEventCount() {
  return readQueue().length;
}

export function flushFailedEvents() {
  if (typeof window === "undefined") return;
  const events = readQueue();
  const oldestAllowed = Date.now() - MAX_EVENT_AGE_MS;
  // Resolve delayed settings once, then retry only the pixels that failed.
  let resolved = false;
  const remaining = events.flatMap((event) => {
    if (!event?.pendingPixels || !pixelsReady) return [event];
    resolved = true;
    return Array.from(activePixels, pixelId => ({ ...event, pendingPixels: false, pixelId }));
  }).filter((event) =>
    event?.queuedAt > oldestAllowed &&
    ["meta", "meta_purchase", "gtm"].includes(event.type) && !send(event)
  );
  if (resolved || remaining.length !== events.length || fallback !== null) writeQueue(remaining);
}

export function startFailedEventQueue() {
  if (typeof window === "undefined") return () => {};

  const flush = () => flushFailedEvents();
  window.addEventListener("asokini:gtm-ready", flush);
  window.addEventListener("online", flush);
  window.addEventListener("focus", flush);
  const timer = window.setInterval(flush, 30_000);
  flush();

  return () => {
    window.removeEventListener("asokini:gtm-ready", flush);
    window.removeEventListener("online", flush);
    window.removeEventListener("focus", flush);
    window.clearInterval(timer);
  };
}
