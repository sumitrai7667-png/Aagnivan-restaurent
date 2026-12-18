import * as React from "react";
import { cn } from "@/lib/utils";

export function Label({ htmlFor, children, required }: { htmlFor?: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="label">
      {children}
      {required ? <span className="ml-1 text-ember">*</span> : null}
    </label>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...props }, ref) {
    return (
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn("field", invalid && "border-red-600", className)}
        {...props}
      />
    );
  }
);

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn("field min-h-[92px] resize-y", invalid && "border-red-600", className)}
      {...props}
    />
  );
});

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ className, invalid, children, ...props }, ref) {
    return (
      <select ref={ref} aria-invalid={invalid || undefined} className={cn("field pr-9", invalid && "border-red-600", className)} {...props}>
        {children}
      </select>
    );
  }
);

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p className="err" role="alert">
      {children}
    </p>
  );
}

export function Checkbox({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: React.ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-2.5 text-[13px] leading-relaxed text-charcoal", className)}>
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 appearance-none border-2 border-ink bg-white checked:bg-ember focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
        {...props}
      />
      <span>{label}</span>
    </label>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-6 w-11 shrink-0 border-2 border-ink transition-colors",
        checked ? "bg-ember" : "bg-white"
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-4 w-4 bg-ink transition-all",
          checked ? "left-[22px]" : "left-0.5"
        )}
      />
    </button>
  );
}
