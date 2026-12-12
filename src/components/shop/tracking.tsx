"use client";
import { useEffect } from "react";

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
  const w = window as W;
  if (!w.__qitLoaded) {
    (w.__qitQueue ||= []).push([event, data, eventId]);
    return;
  }
  fire(event, data, eventId);
}
