"use client";
import { useFormStatus } from "react-dom";

export function Submit({ children = "সেভ করুন", className = "btn btn-brand", confirm: msg, title }: { children?: React.ReactNode; className?: string; confirm?: string; title?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} title={title} aria-label={title} onClick={(e) => { if (msg && !window.confirm(msg)) e.preventDefault(); }}>
      {pending ? "অপেক্ষা করুন..." : children}
    </button>
  );
}
