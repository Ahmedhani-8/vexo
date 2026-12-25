import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { COPY } from '../context/preferences';
import { getSurpriseRecommendation } from './api';

const componentSource = readFileSync(new URL('../components/layout/SurpriseMeDialog.tsx', import.meta.url), 'utf8');
const mascotSource = readFileSync(new URL('../components/layout/SurpriseMascot.tsx', import.meta.url), 'utf8');
const menuSource = readFileSync(new URL('../pages/MenuPage.tsx', import.meta.url), 'utf8');
const preferencesSource = readFileSync(new URL('../context/preferences.tsx', import.meta.url), 'utf8');
const stylesSource = readFileSync(new URL('../styles/index.css', import.meta.url), 'utf8');

describe('Surprise Me customer experience', () => {
  it('opens a mobile-safe dialog and renders the selected offer state', () => {
    expect(componentSource).toContain('setOpen(true)');
    expect(componentSource).toContain('max-h-[90vh]');
    expect(componentSource).toContain('offer.name');
    expect(menuSource).toContain('<SurpriseMascot />');
    expect(componentSource).not.toContain('surpriseBudget');
    expect(componentSource).not.toContain('surpriseCategory');
    expect(componentSource).not.toContain('surpriseHunger');
  });

  it('fetches an existing offer without preference filters', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      message: 'ok', data: null,
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));

    await getSurpriseRecommendation('bella');

    expect(fetchMock).toHaveBeenCalledWith('/api/v1/public/restaurants/bella/surprise', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({}),
    }));
    fetchMock.mockRestore();
  });

  it('reuses cart addItem and does not bypass a modifier system', () => {
    expect(componentSource).toContain('const { addItem } = useCart()');
    expect(componentSource).toContain('addItem({');
    expect(componentSource).toContain("t('addOfferToCart')");
    expect(componentSource).toContain("t('offerAdded')");
    expect(componentSource).not.toContain('window.location');
  });

  it('has complete English and Arabic copy without changing direction', () => {
    expect(COPY.surpriseMe).toEqual({ en: '✨ Surprise Me', ar: '✨ فاجئني' });
    expect(COPY.surpriseEmpty).toEqual({ en: 'No surprise offers are available right now.', ar: 'لا توجد عروض مفاجآت متاحة حالياً.' });
    expect(preferencesSource).toContain("dir: 'ltr' as const");
    expect(COPY.surpriseClickMe).toEqual({ en: 'Surprise Me', ar: 'فاجئني' });
    expect(COPY.openSurpriseMe).toEqual({ en: 'Open Surprise Me', ar: 'افتح فاجئني' });
  });

  it('shows only the mascot and no plain duplicate trigger', () => {
    expect(mascotSource).toContain('<SurpriseMeDialog');
    expect(componentSource).not.toContain('<Button className="gap-2 whitespace-nowrap"');
    expect(menuSource.match(/<SurpriseMascot/g)).toHaveLength(1);
  });

  it('opens the existing dialog from one keyboard-accessible mascot and bubble trigger', () => {
    expect(mascotSource).toContain('type="button"');
    expect(mascotSource).toContain('aria-label={t(\'openSurpriseMe\')}');
    expect(mascotSource).toContain('onClick={openDialog}');
    expect(mascotSource).toContain("{t('surpriseClickMe')}");
    expect(componentSource).toContain('{trigger(() => setOpen(true))}');
  });

  it('dismisses only in session storage without changing restaurant settings', () => {
    expect(mascotSource).toContain("`vexo:surprise-mascot-dismissed:${restaurantSlug}`");
    expect(mascotSource).toContain("sessionStorage.setItem(dismissalKey, '1')");
    expect(mascotSource).toContain('setDismissed(true)');
    expect(mascotSource).not.toContain('updateSettings');
    expect(mascotSource).not.toContain('fetch(');
  });

  it('uses mobile safe-area positioning and respects reduced motion', () => {
    expect(stylesSource).toContain('env(safe-area-inset-bottom)');
    expect(stylesSource).toContain('@media (prefers-reduced-motion: reduce)');
    expect(stylesSource).toContain('animation: none !important');
    expect(mascotSource).toContain('w-[108px]');
    expect(mascotSource).toContain('lg:w-[220px]');
  });
});
