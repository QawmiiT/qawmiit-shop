"use client";
import { useActionState } from "react";
import { createApiKey } from "@/app/admin/actions/more";

export function ApiKeyForm() {
  const [state, action, pending] = useActionState(createApiKey, {});
  return (
    <div>
      <form action={action} className="grid sm:grid-cols-4 gap-2 items-end text-sm">
        <div className="sm:col-span-2"><label className="label" htmlFor="k-name">নাম</label><input id="k-name" name="name" className="input" placeholder="WooCommerce / নিজের অ্যাপ" required /></div>
        <fieldset className="sm:col-span-2 flex flex-wrap gap-3">
          <legend className="label">অনুমতি</legend>
          {["orders:read", "orders:write", "products:read"].map((sc) => (
            <label key={sc} className="flex items-center gap-1"><input type="checkbox" name="scopes" value={sc} defaultChecked={sc.endsWith("read")} /> {sc}</label>
          ))}
        </fieldset>
        <button className="btn btn-brand" disabled={pending}>{pending ? "..." : "Generate API Key"}</button>
      </form>
      {state.key && (
        <div className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm">
          <p className="font-semibold">নতুন কী (এখনই কপি করুন, আর দেখানো হবে না):</p>
          <code className="block break-all mt-1 select-all">{state.key}</code>
        </div>
      )}
    </div>
  );
}
