import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import mascotAsset from '../../assets/vexo-mascot/vexo-mascot.webp';
import { usePreferences } from '../../context/preferences';
import { useRestaurantSession } from '../../context/restaurant-session';
import { SurpriseMeDialog } from './SurpriseMeDialog';

export const mascotDismissedKey = (restaurantSlug: string): string => `vexo:surprise-mascot-dismissed:${restaurantSlug}`;

export function SurpriseMascot(): JSX.Element | null {
  const { restaurant } = useRestaurantSession();
  const { t } = usePreferences();
  const dismissalKey = restaurant ? mascotDismissedKey(restaurant.slug) : null;
  const [dismissed, setDismissed] = useState(() => restaurant ? sessionStorage.getItem(mascotDismissedKey(restaurant.slug)) === '1' : false);

  useEffect(() => {
    setDismissed(dismissalKey ? sessionStorage.getItem(dismissalKey) === '1' : false);
  }, [dismissalKey]);

  if (! restaurant || dismissed) return null;

  return (
    <SurpriseMeDialog
      trigger={(openDialog) => (
        <aside className="vexo-mascot-shell fixed z-30" aria-label={t('openSurpriseMe')}>
          <button
            type="button"
            className="vexo-mascot-trigger group relative block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9408] focus-visible:ring-offset-2"
            aria-label={t('openSurpriseMe')}
            onClick={openDialog}
          >
            <span className="vexo-mascot-bubble absolute bottom-[102%] right-[42%] z-[60] min-w-[112px] whitespace-nowrap rounded-2xl border border-[#FF9408] bg-[#1A0F12]/95 px-4 py-2.5 text-center shadow-[0_0_24px_rgba(255,148,8,0.45)] backdrop-blur-md" style={{ color: '#ffffff', fontSize: '1.125rem', fontWeight: 900, lineHeight: 1.2 }}>
              <strong className="block" style={{ color: '#ffffff', opacity: 1, visibility: 'visible' }}>{t('surpriseClickMe')}</strong>
              <span className="absolute -bottom-2 right-1/2 h-4 w-4 translate-x-1/2 rotate-45 border-b border-r border-[#FF9408] bg-[#1A0F12]" aria-hidden="true" />
            </span>
            <span className="vexo-mascot-sparkle absolute right-2 top-12 text-[#FFD700]" aria-hidden="true"><Sparkles size={20} /></span>
            <img
              src={mascotAsset}
              alt=""
              loading="lazy"
              draggable={false}
              className="vexo-mascot-image relative z-10 h-auto w-[108px] select-none drop-shadow-[0_14px_20px_rgba(40,28,120,0.4)] sm:w-[138px] lg:w-[220px]"
            />
            <span className="vexo-mascot-platform absolute bottom-1 left-1/2 h-4 w-3/4 -translate-x-1/2 rounded-full bg-gradient-to-r from-[#95122C]/30 via-[#FF9408]/65 to-[#F3500A]/30 blur-md" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t('close')}
            className="absolute right-1 top-1 z-20 rounded-full bg-ink-950/75 px-2 py-1 text-xs font-bold text-white"
            onClick={() => {
              if (dismissalKey) sessionStorage.setItem(dismissalKey, '1');
              setDismissed(true);
            }}
          >
            ×
          </button>
        </aside>
      )}
    />
  );
}
