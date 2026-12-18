"use client";
import { useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  hint?: string;
  error?: string;
  /** "bubble" = uppercase comic lettering (speech bubble text); "plain" = normal entry (parking row, locker #). */
  tone?: "bubble" | "plain";
}

export function TextInput({ label, hint, error, tone = "plain", className, id, ...rest }: TextInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="font-display text-lg tracking-wider">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        className={cn(
          "h-12 rounded-lg bg-white px-3 text-ink ink-border shadow-ink-sm",
          tone === "bubble" ? "font-bubble font-extrabold uppercase" : "font-body font-bold",
          error && "border-coral",
          className,
        )}
        {...rest}
      />
      {error ? (
        <p id={`${inputId}-error`} className="text-[13px] font-extrabold text-coral-dark">{error}</p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-[13px] font-bold text-slate">{hint}</p>
      ) : null}
    </div>
  );
}
