import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

type GlowVariant = "purple" | "pink" | "orange" | "blue" | "green" | "amber";

const glowColors: Record<GlowVariant, { bg: string; ring: string; text: string }> = {
  purple: { bg: "bg-purple-500/15", ring: "ring-purple-500/30", text: "text-purple-400" },
  pink: { bg: "bg-pink-500/15", ring: "ring-pink-500/30", text: "text-pink-400" },
  orange: { bg: "bg-orange-500/15", ring: "ring-orange-500/30", text: "text-orange-400" },
  blue: { bg: "bg-blue-500/15", ring: "ring-blue-500/30", text: "text-blue-400" },
  green: { bg: "bg-emerald-500/15", ring: "ring-emerald-500/30", text: "text-emerald-400" },
  amber: { bg: "bg-amber-500/15", ring: "ring-amber-500/30", text: "text-amber-400" },
};

interface GlowIconProps {
  children: ReactNode;
  variant?: GlowVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "h-8 w-8 rounded-lg",
  md: "h-10 w-10 rounded-xl",
  lg: "h-14 w-14 rounded-2xl",
};

export function GlowIcon({ children, variant = "purple", size = "md", className }: GlowIconProps) {
  const c = glowColors[variant];
  return (
    <div
      className={cn(
        "flex items-center justify-center ring-1 transition-all duration-200 hover:scale-105",
        sizeMap[size],
        c.bg,
        c.ring,
        className,
      )}
    >
      <span className={c.text}>{children}</span>
    </div>
  );
}

interface StatIconProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  variant?: GlowVariant;
  className?: string;
}

export function StatIcon({ icon, label, value, variant = "purple", className }: StatIconProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <GlowIcon variant={variant} size="md">
        {icon}
      </GlowIcon>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-lg font-bold tracking-tight">{value}</p>
      </div>
    </div>
  );
}
