import { useState } from "react";
import { cn } from "@/lib/utils";
import { useDirection } from "@/providers/display-provider";

interface VexoLogoProps {
  size?: "sm" | "md" | "lg";
  showWord?: boolean;
  showAdmin?: boolean;
  className?: string;
  name?: string;
}

const sizes = {
  sm: { box: "h-8 w-8", text: "text-[10px]", word: "text-sm" },
  md: { box: "h-9 w-9", text: "text-[10px]", word: "text-base" },
  lg: { box: "h-12 w-12", text: "text-xs", word: "text-lg" },
};

function FallbackMark({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const s = sizes[size];
  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={cn(s.box, "shrink-0 rounded-xl", className)}>
      <defs>
        <linearGradient id="vexo-g" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6C5CFF" />
          <stop offset="0.5" stopColor="#FF4D9D" />
          <stop offset="1" stopColor="#FF8B20" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="#0D0F1A" />
      <path
        d="M13 18C13 15.791 14.791 14 17 14H23.5L33.5 30.5L43.5 14H50C52.209 14 54 15.791 54 18V46C54 48.209 52.209 50 50 50H43.5V33.5L35.5 46H31.5L23.5 33.5V50H17C14.791 50 13 48.209 13 46V18Z"
        fill="url(#vexo-g)"
      />
    </svg>
  );
}

export function VexoMark({ size = "md", className }: { size?: "sm" | "md" | "lg"; className?: string }) {
  const { platformLogoUrl } = useDirection();
  const [imgError, setImgError] = useState(false);
  const s = sizes[size];

  if (platformLogoUrl && !imgError) {
    return (
      <img
        src={platformLogoUrl}
        alt="Platform logo"
        className={cn(s.box, "shrink-0 rounded-xl object-cover", className)}
        onError={() => setImgError(true)}
      />
    );
  }

  return <FallbackMark size={size} className={className} />;
}

export function VexoLogo({ size = "md", showWord = true, showAdmin = true, className, name }: VexoLogoProps) {
  const { platformName } = useDirection();
  const displayName = name ?? platformName;
  const s = sizes[size];
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <VexoMark size={size} />
      {showWord && (
        <div>
          <p className={cn("font-semibold uppercase tracking-[0.32em] text-muted-foreground", s.text)}>{displayName}</p>
          {showAdmin && <p className={cn("font-semibold text-foreground", s.word)}>Admin</p>}
        </div>
      )}
    </div>
  );
}
