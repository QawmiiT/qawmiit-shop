"use client";
import { useEffect, useRef } from "react";

const URL = "https://www.qawmiit.com";
const BOX: [string, string][] = [
  ["display", "block"], ["visibility", "visible"], ["opacity", "1"], ["position", "static"], ["transform", "none"], ["clip-path", "none"],
  ["height", "auto"], ["max-height", "none"], ["overflow", "visible"], ["font-size", "12px"], ["line-height", "1.6"],
  ["padding", "8px 16px"], ["margin", "0"], ["text-align", "center"], ["background", "#0b1220"], ["color", "#cbd5e1"], ["filter", "none"],
];
const LINK: [string, string][] = [
  ["display", "inline"], ["visibility", "visible"], ["opacity", "1"], ["color", "#f4c978"], ["font-weight", "600"], ["font-size", "12px"], ["text-decoration", "none"],
];

/**
 * Fixed theme credit under the footer. It has no setting; inline !important styles and a watcher
 * keep it visible even if custom CSS/scripts try to hide, change or remove it.
 */
export function ThemeCredit() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const parent = el.parentElement;
    let boxCss = "", linkCss = "";
    const enforce = () => {
      if (parent && !el.isConnected) parent.appendChild(el);
      if (el.textContent !== "Developed by Qawmi iT") {
        el.textContent = "Developed by ";
        const a = document.createElement("a");
        el.appendChild(a);
      }
      const a = el.querySelector("a")!;
      if (a.getAttribute("href") !== URL) a.setAttribute("href", URL);
      if (a.getAttribute("target") !== "_blank") a.setAttribute("target", "_blank");
      if (a.getAttribute("rel") !== "noopener") a.setAttribute("rel", "noopener");
      if (a.textContent !== "Qawmi iT") a.textContent = "Qawmi iT";
      if (el.hasAttribute("hidden")) el.removeAttribute("hidden");
      // Compare with what we applied last time (browsers normalise colours), so this never loops.
      if (!boxCss || el.style.cssText !== boxCss) { el.removeAttribute("style"); for (const [k, v] of BOX) el.style.setProperty(k, v, "important"); boxCss = el.style.cssText; }
      if (!linkCss || a.style.cssText !== linkCss) { a.removeAttribute("style"); for (const [k, v] of LINK) a.style.setProperty(k, v, "important"); linkCss = a.style.cssText; }
    };
    enforce();
    const mo = new MutationObserver(enforce);
    mo.observe(el, { attributes: true, childList: true, characterData: true, subtree: true });
    if (parent) mo.observe(parent, { childList: true });
    const t = setInterval(enforce, 3000);
    return () => { mo.disconnect(); clearInterval(t); };
  }, []);
  return (
    <p ref={ref} id="qit-credit" style={{ background: "#0b1220", color: "#cbd5e1", fontSize: 12, padding: "8px 16px", textAlign: "center" }}>
      Developed by <a href={URL} target="_blank" rel="noopener" style={{ color: "#f4c978", fontWeight: 600 }}>Qawmi iT</a>
    </p>
  );
}
