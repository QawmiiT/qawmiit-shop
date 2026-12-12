"use client";
import { Printer } from "lucide-react";
export function PrintButton() {
  return <button onClick={() => window.print()} className="btn btn-brand no-print"><Printer size={16} /> প্রিন্ট করুন</button>;
}
