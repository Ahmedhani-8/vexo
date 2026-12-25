import { useEffect, useState } from 'react';
import { getPlatformBranding, type PlatformBranding } from '../lib/api';

let cachedBranding: PlatformBranding | null = null;

export function usePlatformBranding(): PlatformBranding {
  const [branding, setBranding] = useState<PlatformBranding>(
    cachedBranding ?? { platform_name: 'Prestige', platform_logo_url: null },
  );

  useEffect(() => {
    if (cachedBranding) return;

    getPlatformBranding()
      .then((data) => {
        cachedBranding = data;
        setBranding(data);

        const link = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
        if (link) {
          if (data.platform_logo_url) {
            link.href = `${data.platform_logo_url}?v=${Date.now()}`;
            link.type = 'image/png';
          }
        }
      })
      .catch(() => {
        // Use defaults
      });
  }, []);

  return branding;
}
