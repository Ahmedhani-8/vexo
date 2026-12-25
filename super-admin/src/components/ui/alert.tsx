import type * as React from "react";
import { cn } from "@/lib/utils";

function Alert({ className, variant = "default", ...props }: React.HTMLAttributes<HTMLDivElement> & { variant?: "default" | "destructive" | "success" | "warning" }) {
  const variants: Record<string, string> = {
    default: "bg-background text-foreground border",
    destructive: "border-destructive/50 text-destructive bg-destructive/5",
    success: "border-emerald-500/50 text-emerald-700 bg-emerald-50",
    warning: "border-amber-500/50 text-amber-700 bg-amber-50",
  };

  return <div role="alert" className={cn("relative w-full rounded-lg border p-4", variants[variant], className)} {...props} />;
}

function AlertTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h5 className={cn("mb-1 font-medium leading-none tracking-tight", className)} {...props} />;
}

function AlertDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <div className={cn("text-sm [&_p]:leading-relaxed", className)} {...props} />;
}

export { Alert, AlertTitle, AlertDescription };
