// Form controls with a label and an error message, wired for react-hook-form.
// React 19 passes `ref` as a normal prop, so {...register("email")} works directly.
import type { ComponentProps, ReactNode } from "react";

const CONTROL =
  "w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition " +
  "focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-100";

function controlClass(error?: string) {
  return `${CONTROL} ${error ? "border-red-400" : "border-slate-300"}`;
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
}

function FieldWrapper({ label, error, hint, id, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : (
        hint && <p className="text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

export function Input({ label, error, hint, id, name, ...rest }: FieldProps & ComponentProps<"input">) {
  const fieldId = id ?? name ?? label;
  return (
    <FieldWrapper label={label} error={error} hint={hint} id={fieldId}>
      <input id={fieldId} name={name} aria-invalid={!!error} className={controlClass(error)} {...rest} />
    </FieldWrapper>
  );
}

export function Textarea({ label, error, hint, id, name, ...rest }: FieldProps & ComponentProps<"textarea">) {
  const fieldId = id ?? name ?? label;
  return (
    <FieldWrapper label={label} error={error} hint={hint} id={fieldId}>
      <textarea id={fieldId} name={name} aria-invalid={!!error} rows={3} className={controlClass(error)} {...rest} />
    </FieldWrapper>
  );
}

export function Select({ label, error, hint, id, name, children, ...rest }: FieldProps & ComponentProps<"select">) {
  const fieldId = id ?? name ?? label;
  return (
    <FieldWrapper label={label} error={error} hint={hint} id={fieldId}>
      <select id={fieldId} name={name} aria-invalid={!!error} className={controlClass(error)} {...rest}>
        {children}
      </select>
    </FieldWrapper>
  );
}