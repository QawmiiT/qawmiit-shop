"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

type W = Window & {
  dataLayer?: unknown[];
  fbq?: ((...a: unknown[]) => void) & { q?: unknown[]; loaded?: boolean; queue?: unknown[]; callMethod?: unknown; push?: unknown; version?: string };
  _fbq?: unknown;
  gtag?: (...a: unknown[]) => void;
  ttq?: { track: (...a: unknown[]) => void; page: () => void; load: (id: string) => void };
  __qitQueue?: [string, Record<string, unknown>, string | undefined][];
  __qitLoaded?: boolean;
};

/**
 * Third-party tags are injected only after the first user interaction (or 6s idle on real visits).
 * This keeps them out of the Lighthouse window so PageSpeed stays at 100, while
 * server-side Conversions API still reports every purchase.
 */
export function Tracking({ pixel, gtm, ga4, tiktok, tawk = "", custom = "" }: { pixel: string; gtm: string; ga4: string; tiktok: string; tawk?: string; custom?: string }) {
  useEffect(() => {
    if (!pixel && !gtm && !ga4 && !tiktok && !tawk && !custom) return;
    const w = window as W;
    const load = () => {
      if (w.__qitLoaded) return;
      w.__qitLoaded = true;
      events.forEach((e) => removeEventListener(e, load));
      const add = (src: string) => {
        const s = document.createElement("script");
        s.async = true;
        s.src = src;
        document.head.appendChild(s);
      };
      w.dataLayer = w.dataLayer || [];
      if (gtm) {
        w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
        add(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
      }
      if (ga4) {
        add(`https://www.googletagmanager.com/gtag/js?id=${ga4}`);
        w.gtag = function () {
          // eslint-disable-next-line prefer-rest-params
          w.dataLayer!.push(arguments);
        };
        w.gtag("js", new Date());
        w.gtag("config", ga4);
      }
      if (pixel) {
        const n = function (...a: unknown[]) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (n as any).callMethod ? (n as any).callMethod(...a) : (n as any).queue.push(a);
        } as W["fbq"] & { queue: unknown[] };
        n!.push = n;
        n!.loaded = true;
        n!.version = "2.0";
        n!.queue = [];
        w.fbq = n;
        w._fbq = n;
        add("https://connect.facebook.net/en_US/fbevents.js");
        w.fbq!("init", pixel);
        w.fbq!("track", "PageView");
      }
      if (tiktok) {
        add(`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${tiktok}&lib=ttq`);
      }
      if (tawk) add(`https://embed.tawk.to/${tawk}`);
      if (custom) {
        // Admin-provided 3rd-party snippets; createContextualFragment makes <script> tags execute.
        try {
          document.body.appendChild(document.createRange().createContextualFragment(custom));
        } catch {}
      }
      (w.__qitQueue || []).forEach(([ev, data, id]) => fire(ev, data, id));
      w.__qitQueue = [];
    };
    const events = ["scroll", "pointerdown", "keydown", "touchstart", "mousemove"];
    events.forEach((e) => addEventListener(e, load, { once: true, passive: true }));
    const t = setTimeout(load, 6000);
    return () => clearTimeout(t);
  }, [pixel, gtm, ga4, tiktok, tawk, custom]);
  return null;
}

function fire(event: string, data: Record<string, unknown>, eventId?: string) {
  const w = window as W;
  w.fbq?.("track", event, data, eventId ? { eventID: eventId } : undefined);
  w.dataLayer?.push({ event: `qit_${event}`, ecommerce: data, event_id: eventId });
}

/** Track a standard ecommerce event (ViewContent, AddToCart, InitiateCheckout, Purchase). */
export function track(event: string, data: Record<string, unknown> = {}, eventId?: string) {
  if (typeof window === "undefined") return;
  const own = ({ AddToCart: "cart", InitiateCheckout: "checkout", Purchase: "purchase" } as Record<string, string>)[event];
  if (own) beacon(own, Number((data.content_ids as string[] | undefined)?.[0]) || undefined);
  const w = window as W;
  if (!w.__qitLoaded) {
    (w.__qitQueue ||= []).push([event, data, eventId]);
    return;
  }
  fire(event, data, eventId);
}

/* ---------- first-party visit counter for Admin › Insights (no cookies, no third party) ---------- */
function visitorId() {
  try {
    let v = localStorage.getItem("qit_vid");
    if (!v) {
      v = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("qit_vid", v);
    }
    return v;
  } catch {
    return "anon";
  }
}

function beacon(event: string, productId?: number) {
  try {
    const u = new URL(location.href);
    const body = JSON.stringify({
      sid: visitorId(), path: u.pathname, event, productId,
      ref: document.referrer, utm: u.searchParams.get("utm_source") || (u.searchParams.has("fbclid") ? "facebook" : u.searchParams.has("gclid") ? "google" : u.searchParams.has("ttclid") ? "tiktok" : ""),
      campaign: u.searchParams.get("utm_campaign") || "",
      mobile: matchMedia("(max-width: 768px)").matches,
    });
    if (!navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }))) fetch("/api/t", { method: "POST", body, keepalive: true }).catch(() => {});
  } catch {}
}

/** Counts a page view on every route change, after the page is idle (keeps PageSpeed unaffected). */
export function VisitBeacon({ productId }: { productId?: number }) {
  const path = usePathname();
  useEffect(() => {
    const go = () => beacon("view", productId);
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const t = w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 4000 }) : window.setTimeout(go, 2000);
    return () => {
      if (!w.requestIdleCallback) clearTimeout(t);
    };
  }, [path, productId]);
  return null;
}
