"use client";
export function SelectAll({ form }: { form: string }) {
  return (
    <input
      type="checkbox"
      aria-label="সব সিলেক্ট"
      className="w-4 h-4"
      onChange={(e) => document.querySelectorAll<HTMLInputElement>(`#${form} input[name=ids]`).forEach((c) => (c.checked = e.target.checked))}
    />
  );
}
