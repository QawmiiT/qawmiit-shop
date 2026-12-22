"use client";
/** Header checkbox that toggles every `input[name=pick]` on the page. */
export function PickAll() {
  return (
    <input
      type="checkbox"
      aria-label="সব সিলেক্ট"
      className="w-4 h-4"
      onChange={(e) => document.querySelectorAll<HTMLInputElement>("input[name=pick]").forEach((c) => (c.checked = e.target.checked))}
    />
  );
}
