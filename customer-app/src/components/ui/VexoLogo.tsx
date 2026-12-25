import { useState } from 'react';
import clsx from 'clsx';
import { usePlatformBranding } from '../../hooks/use-platform-branding';

interface VexoLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWord?: boolean;
  className?: string;
}

const sizes = {
  sm: { box: 'h-8 w-8', text: 'text-[10px]', word: 'text-sm' },
  md: { box: 'h-11 w-11', text: 'text-xs', word: 'text-base' },
  lg: { box: 'h-14 w-14', text: 'text-sm', word: 'text-xl' },
};

export function VexoMark({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const { platform_logo_url, platform_name } = usePlatformBranding();
  const [imgError, setImgError] = useState(false);
  const s = sizes[size];

  if (platform_logo_url && !imgError) {
    return (
      <img
        src={platform_logo_url}
        alt={platform_name}
        className={clsx(s.box, 'shrink-0 rounded-2xl object-cover', className)}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className={clsx(s.box, 'shrink-0 rounded-2xl', className)}>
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

export function VexoLogo({ size = 'md', showWord = true, className }: VexoLogoProps) {
  const { platform_name } = usePlatformBranding();
  const s = sizes[size];
  return (
    <div className={clsx('flex items-center gap-2.5', className)}>
      <VexoMark size={size} />
      {showWord && (
        <div>
          <p className={clsx('font-semibold uppercase tracking-[0.32em] text-ink-500', s.text)}>{platform_name}</p>
          <p className={clsx('font-semibold text-ink-950', s.word)}>Smart Menus</p>
        </div>
      )}
    </div>
  );
}
