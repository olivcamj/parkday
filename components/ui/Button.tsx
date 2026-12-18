import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"   // coral: main action ("TO BE CONTINUED...", "ADD TO MY COMIC")
  | "kid"       // sunshine: big kid actions ("RODE IT!", "LET'S GO!")
  | "secondary" // white: alternate actions ("SHAKE AGAIN", "BACK TO QUEST")
  | "dark"      // ink with sunshine text: selected filter, "ALL"
  | "success"   // green: confirmed state ("ADDED TO TODAY'S COMIC!")
  | "stamp";    // tilted outline: finished ride ("COMPLETE!")

export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-display tracking-wider select-none " +
  "disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-coral text-white ink-border-thick rounded-panel shadow-ink-lg press",
  kid: "bg-sunshine text-ink ink-border-thick rounded-panel shadow-ink press",
  secondary: "bg-white text-ink ink-border-thick rounded-panel shadow-ink press",
  dark: "bg-ink text-sunshine ink-border-thick rounded-panel press",
  success: "bg-together text-white ink-border-thick rounded-panel shadow-ink-lg",
  stamp: "bg-transparent text-together border-[3px] border-together rounded-md -rotate-[8deg]",
};

// All sizes keep a 44px+ touch target.
const sizes: Record<ButtonSize, string> = {
  sm: "h-11 px-3 text-[17px]",
  md: "h-12 px-4 text-[19px]",
  lg: "h-14 px-6 text-[24px]",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

/** Use for links that should look like buttons: <Link className={buttonClasses({...})}> */
export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; className?: string } = {}) {
  return cn(base, variants[variant], sizes[size], fullWidth && "w-full", className);
}

export function Button({ variant = "primary", size = "md", fullWidth, className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, fullWidth, className })} {...rest} />;
}
