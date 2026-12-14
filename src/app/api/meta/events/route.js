import { isIP } from "node:net";
import { after } from "next/server";
import { z } from "zod";
import { serverFetch } from "@/services/apiClient";

const eventSchema = z.object({
  name: z.enum(["PageView", "ViewContent", "AddToCart", "InitiateCheckout", "Contact"]),
  id: z.string().regex(/^[\w-]{1,100}$/),
  pathname: z.string().startsWith("/").max(1024),
  details: z.object({
    content_ids: z.array(z.string().max(100)).max(100).optional(),
    content_name: z.string().max(300).optional(),
    content_type: z.literal("product").optional(),
    value: z.number().min(0).optional(),
    currency: z.literal("BDT").optional(),
    num_items: z.number().int().min(0).optional(),
    channel: z.enum(["whatsapp", "messenger"]).optional(),
  }).default({}),
});

const maxBodyLength = 12_000;

export async function POST(request) {
  const origin = request.headers.get("origin");
  const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.asokini.com").origin;
  const allowedOrigins = [siteOrigin, "https://www.asokini.com", "https://asokini.com"];
  if (process.env.NODE_ENV !== "production") allowedOrigins.push(request.nextUrl.origin);
  if (!allowedOrigins.includes(origin) || request.headers.get("sec-fetch-site") === "cross-site") {
    return new Response(null, { status: 403 });
  }

  const token = process.env.META_CAPI_ACCESS_TOKEN?.trim();
  if (!token) return new Response(null, { status: 204 });

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 415 });
  }

  if (Number(request.headers.get("content-length")) > maxBodyLength) {
    return new Response(null, { status: 413 });
  }

  let event;
  let source;
  try {
    const body = await request.text();
    if (body.length > maxBodyLength) return new Response(null, { status: 413 });
    event = eventSchema.parse(JSON.parse(body));
    source = new URL(event.pathname, origin);
  } catch {
    return new Response(null, { status: 400 });
  }

  if (source.origin !== origin || /^\/(admin|api)(\/|$)/i.test(source.pathname)) {
    return new Response(null, { status: 400 });
  }

  const userAgent = request.headers.get("user-agent");
  if (!userAgent) return new Response(null, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  const userData = {
    client_user_agent: userAgent,
    client_ip_address: ip && isIP(ip) ? ip : undefined,
    fbp: request.cookies.get("_fbp")?.value,
    fbc: request.cookies.get("_fbc")?.value,
  };
  const eventTime = Math.floor(Date.now() / 1000);

  after(async () => {
    const settings = await serverFetch("/settings", { tags: ["settings"], revalidate: 60 });
    const pixelId = String(settings?.pixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID || "").trim();
    if (settings?.pixelEnabled === false || !/^\d+$/.test(pixelId)) return;

    const version = process.env.META_GRAPH_API_VERSION || "v25.0";
    const testEventCode = process.env.META_TEST_EVENT_CODE?.trim();

    try {
      const response = await fetch(`https://graph.facebook.com/${version}/${pixelId}/events`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          data: [{
            event_name: event.name,
            event_id: event.id,
            event_time: eventTime,
            action_source: "website",
            event_source_url: source.origin + source.pathname,
            user_data: userData,
            custom_data: event.details,
          }],
          ...(testEventCode ? { test_event_code: testEventCode } : {}),
        }),
        signal: AbortSignal.timeout(5_000),
      });
      const result = await response.json();
      if (!response.ok || !result.events_received) {
        console.error("Meta CAPI rejected event:", event.name, response.status, result.error?.code);
      }
    } catch {
      console.error("Meta CAPI request failed:", event.name);
    }
  });

  return new Response(null, { status: 202 });
}
