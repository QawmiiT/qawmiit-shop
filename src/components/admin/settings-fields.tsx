/** Form helpers for settings sections: names follow "section.key.sub". Booleans send a ":present" marker so unchecked boxes save as false. */
export function SBool({ name, label, value }: { name: string; label: string; value: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="hidden" name={`${name}:present`} value="1" />
      <input type="checkbox" name={name} defaultChecked={value} className="w-4 h-4 accent-teal-600" /> {label}
    </label>
  );
}
export function SText({ name, label, value, type = "text", hint, textarea, placeholder }: { name: string; label: string; value: string | number; type?: string; hint?: string; textarea?: boolean; placeholder?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {textarea ? (
        <textarea id={name} name={name} className="input" rows={3} defaultValue={String(value ?? "")} placeholder={placeholder} />
      ) : (
        <input id={name} name={name} type={type} className="input" defaultValue={String(value ?? "")} placeholder={placeholder} />
      )}
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}
export function SSelect({ name, label, value, options }: { name: string; label: string; value: string; options: [string, string][] }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <select id={name} name={name} className="input" defaultValue={value}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );
}
