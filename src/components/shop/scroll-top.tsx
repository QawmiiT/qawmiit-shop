"use client";
import { useLayoutEffect } from "react";

/** Opens the page at the top (image and price), not at the scroll position of the previous page. */
export function ScrollTop({ k }: { k: string }) {
  useLayoutEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [k]);
  return null;
}
