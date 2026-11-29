import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "indigo" | "amber" | "emerald" | "red" | "outline";
}

const variantClasses: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-zinc-100 text-zinc-800",
  indigo: "bg-indigo-50 text-indigo-800 border border-indigo-200",
  amber: "bg-amber-50 text-amber-800 border border-amber-200",
  emerald: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  red: "bg-red-50 text-red-700 border border-red-200",
  outline: "border border-zinc-300 text-zinc-700 bg-white",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
