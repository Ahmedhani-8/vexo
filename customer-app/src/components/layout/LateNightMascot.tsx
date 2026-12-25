import { Moon, Sparkles } from 'lucide-react';
import mascotAsset from '../../assets/vexo-mascot/vexo-mascot.webp';
import { usePreferences } from '../../context/preferences';
import { LateNightDealsDialog } from './LateNightDealsDialog';

export function LateNightMascot(): JSX.Element {
  const { t } = usePreferences();

  return (
    <LateNightDealsDialog trigger={(openDeals) => <aside className="vexo-late-night-shell fixed bottom-4 left-4 z-30 sm:bottom-6 sm:left-6" aria-label={t('openLateNightDeals')}>
      <button type="button" onClick={openDeals} className="vexo-late-night-trigger group relative block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9408]">
        <span className="vexo-late-night-bubble absolute bottom-[102%] left-[28%] z-[60] min-w-[170px] whitespace-nowrap rounded-2xl border border-[#F3500A] bg-[#1A0F12]/95 px-4 py-2.5 text-center shadow-[0_0_24px_rgba(243,80,10,0.45)] backdrop-blur-md" style={{ color: '#ffffff', fontSize: '1.125rem', fontWeight: 900, lineHeight: 1.2 }}>
          <strong className="block" style={{ color: '#ffffff', opacity: 1, visibility: 'visible' }}>{t('lateNightMascot')}</strong>
          <span className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-[#F3500A] bg-[#1A0F12]" aria-hidden="true" />
        </span>
        <span className="absolute left-2 top-8 text-[#FFD700]" aria-hidden="true"><Sparkles size={18} /></span>
        <img src={mascotAsset} alt="" loading="lazy" draggable={false} className="vexo-late-night-image relative z-10 w-[128px] drop-shadow-[0_14px_22px_rgba(255,77,157,0.35)] sm:w-[180px] lg:w-[220px]" />
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-[#95122C]/30 via-[#FF9408]/65 to-[#F3500A]/30 blur-md h-3 w-3/4" aria-hidden="true" />
      </button>
      <span className="absolute bottom-2 right-2 rounded-full bg-[#95122C] p-1 text-white shadow-[0_0_14px_rgba(255,148,8,0.35)]" aria-hidden="true"><Moon size={12} /></span>
    </aside>} />
  );
}
