import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, CreditCard, MessageCircleMore, QrCode, ScanLine, ShieldCheck, Smartphone, Sparkles, Stars, MoonStar, SunMedium, Languages } from 'lucide-react';
import { useRestaurantSession } from '../context/restaurant-session';
import { usePreferences } from '../context/preferences';
import { usePlatformBranding } from '../hooks/use-platform-branding';
import { VexoMark } from '../components/ui/VexoLogo';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { getHomeProjectFeed } from '../lib/api';
import type { HomeProjectProduct } from '../lib/types';
import { formatMoney } from '../lib/format';

export function LandingPage(): JSX.Element {
  const { restaurant, tableToken } = useRestaurantSession();
  const { theme, locale, setLocale, toggleTheme, t } = usePreferences();
  const branding = usePlatformBranding();
  const [homeProducts, setHomeProducts] = useState<HomeProjectProduct[]>([]);

  useEffect(() => {
    void getHomeProjectFeed()
      .then(setHomeProducts)
      .catch(() => setHomeProducts([]));
  }, []);

  const features = [
    { icon: <ScanLine size={18} />, title: 'Instant QR entry', description: 'Fast table resolution with a polished, mobile-first entry experience.' },
    { icon: <Smartphone size={18} />, title: 'Premium browsing', description: 'Large imagery, smooth category pills, and elegant product cards.' },
    { icon: <ShieldCheck size={18} />, title: 'Secure workflow', description: 'Your existing authentication, tenancy, and payment logic stays intact.' },
    { icon: <CreditCard size={18} />, title: 'Clear checkout', description: 'Readable summaries, graceful states, and transparent order confirmation.' },
  ];

  const steps = [
    'Scan the table QR code',
    'Browse a premium menu',
    'Review the cart and checkout',
    'Track order status in real time',
  ];

  const testimonials = [
    { name: 'Noura, Café Owner', quote: 'The experience feels luxurious without changing how we run the kitchen.' },
    { name: 'Omar, Operations Lead', quote: 'Customers understand the flow instantly. It looks polished on every phone.' },
  ];

  return (
    <div className="page-shell space-y-10 py-6 lg:py-10">
      <header className="glass-panel flex items-center justify-between rounded-[1.75rem] px-4 py-3 sm:px-5">
        <Link to="/" className="flex items-center gap-3">
          <VexoMark size="md" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-ink-500">{branding.platform_name}</p>
            <p className="text-sm font-semibold text-ink-950">Smart Menus. Happy Customers.</p>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleTheme} className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white/80 px-3 py-2 text-xs font-semibold text-ink-900 transition hover:bg-ink-50">
            {theme === 'dark' ? <SunMedium size={14} /> : <MoonStar size={14} />}
            {theme === 'dark' ? t('lightMode') : t('darkMode')}
          </button>
          <button type="button" onClick={() => setLocale(locale === 'en' ? 'ar' : 'en')} className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white/80 px-3 py-2 text-xs font-semibold text-ink-900 transition hover:bg-ink-50">
            <Languages size={14} />
            {locale === 'en' ? t('arabic') : t('english')}
          </button>
        </div>
      </header>

      <section className="grid gap-6 overflow-hidden rounded-[2.25rem] border border-white/10 bg-white/5 p-6 shadow-[0_35px_120px_rgba(0,0,0,0.35)] backdrop-blur-2xl lg:grid-cols-[1.15fr_0.85fr] lg:p-8 xl:p-10">
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top,_rgba(108,92,255,0.24),_transparent_38%),radial-gradient(circle_at_85%_20%,_rgba(255,77,157,0.18),_transparent_24%),linear-gradient(180deg,_rgba(17,20,35,0.96),_rgba(13,15,26,0.96))] p-6 sm:p-8">
          <div className="absolute right-6 top-6 hidden h-28 w-28 rounded-full bg-white/8 blur-3xl lg:block" />
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/8 px-3 py-1 text-xs font-semibold uppercase tracking-[0.32em] text-white/70">
            <Sparkles size={12} />
            Smart Menus. Happy Customers.
          </div>
          <h1 className="mt-6 max-w-2xl text-5xl font-bold leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
            <span className="brand-gradient-text">{branding.platform_name}</span> turns every table into a premium digital experience.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-white/72 sm:text-lg">
            Beautiful QR ordering for modern restaurants. Keep your backend, payments, and workflows exactly as they are while giving guests a sharper mobile journey.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            {restaurant ? (
              <Link to={`/r/${restaurant.slug}${tableToken ? `?table=${tableToken}` : ''}`}>
                <Button className="gap-2 px-6 py-3 text-sm sm:text-base">
                  Continue to {restaurant.name}
                  <ArrowRight size={16} />
                </Button>
              </Link>
            ) : (
              <Button className="gap-2 px-6 py-3 text-sm sm:text-base" disabled>
                Scan a QR code to begin
              </Button>
            )}
            <a href="#demo" className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/8 px-6 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/12 hover:text-white">
              Explore the experience
              <ChevronRight size={16} />
            </a>
          </div>

        </div>

        <div className="grid gap-4">
          <Card className="relative overflow-hidden border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))] p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-white/45">QR Entry</p>
                <h2 className="mt-1 text-2xl font-semibold text-white">Premium guest onboarding</h2>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-brand-300">
                <QrCode size={24} />
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-[0.9fr_1.1fr]">
              <div className="rounded-[1.4rem] border border-white/10 bg-[#0f1220] p-4 text-center shadow-[0_18px_50px_rgba(0,0,0,0.25)]">
                <div className="mx-auto flex h-44 max-w-[160px] items-center justify-center rounded-[1.5rem] border border-white/10 bg-white p-3 shadow-2xl shadow-black/30">
                  <div className="w-full rounded-[1.1rem] border border-dashed border-slate-300 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">{branding.platform_name}</span>
                      <span className="text-[10px] font-semibold text-slate-400">Scan me</span>
                    </div>
                    <div className="mt-4 grid grid-cols-5 gap-1">
                      {Array.from({ length: 25 }).map((_, index) => (
                        <span key={index} className={`h-2 w-2 rounded-sm ${index % 3 === 0 || index % 7 === 0 ? 'bg-slate-900' : 'bg-slate-200'}`} />
                      ))}
                    </div>
                  </div>
                </div>
                <p className="mt-4 text-sm text-white/60">Seamless QR onboarding with restaurant-aware routing and table persistence.</p>
              </div>

              <div className="space-y-3">
                {features.map((feature) => (
                  <div key={feature.title} className="flex gap-3 rounded-2xl border border-white/10 bg-white/6 p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-brand-300">
                      {feature.icon}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{feature.title}</h3>
                      <p className="mt-1 text-sm leading-6 text-white/66">{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden border-white/10 bg-[linear-gradient(135deg,rgba(108,92,255,0.18),rgba(255,77,157,0.18),rgba(255,139,32,0.12))] p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-white/55">Restaurant Theme</p>
                <h3 className="mt-1 text-xl font-semibold text-white">Support each restaurant brand</h3>
              </div>
              <Stars className="text-white/80" />
            </div>
            <p className="mt-3 text-sm leading-6 text-white/70">Each restaurant can keep its own identity while the platform remains unmistakably {branding.platform_name}.</p>
          </Card>
        </div>
      </section>

      {homeProducts.length > 0 ? (
        <section className="space-y-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand-600">PRESTIGE</p>
              <h2 className="mt-1 text-3xl font-bold text-ink-950">من البيت</h2>
              <p className="mt-2 text-sm text-ink-600">منتجات منزلية مميزة، محضّرة بحب وتصل لعندك.</p>
            </div>
            <Link to="/home-project" className="text-sm font-semibold text-brand-600">عرض الكل</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {homeProducts.slice(0, 3).map((product) => (
              <Link key={product.id} to="/home-project" className="block">
                <Card className="group overflow-hidden p-3 transition hover:-translate-y-1 hover:border-brand-500/60 hover:shadow-xl">
                  {product.image_url ? <img src={product.image_url} alt={product.name} className="h-44 w-full rounded-2xl object-cover transition duration-300 group-hover:scale-[1.02]" /> : <div className="h-44 rounded-2xl bg-brand-50" />}
                  <p className="mt-3 text-xs font-semibold text-brand-600">{product.restaurant?.name ?? 'مشروع منزلي'}</p>
                  <h3 className="mt-1 text-lg font-bold text-ink-950">{product.name}</h3>
                  <div className="mt-3 flex items-center justify-between">
                    <strong className="text-brand-600">{formatMoney(product.price, locale)}</strong>
                    <span className="rounded-full bg-brand-500 px-3 py-1.5 text-xs font-bold text-white">عرض المنتجات</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section id="demo" className="grid gap-4 lg:grid-cols-2">
        <Card className="border-white/10 bg-white/6 p-6">
          <p className="text-xs uppercase tracking-[0.28em] text-white/45">How it works</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">From scan to checkout in four steps</h2>
          <div className="mt-5 space-y-3">
            {steps.map((step, index) => (
              <div key={step} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/6 px-4 py-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">0{index + 1}</div>
                <span className="text-sm text-white/80">{step}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border-white/10 bg-white/6 p-6">
          <p className="text-xs uppercase tracking-[0.28em] text-white/45">Pricing</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Flexible plans for hospitality teams</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { name: 'Starter', price: '$29', note: 'For a single restaurant', accent: 'from-[#6c5cff] to-[#8f83ff]' },
              { name: 'Growth', price: '$79', note: 'For multi-location teams', accent: 'from-[#ff4d9d] to-[#ff8b20]' },
              { name: 'Enterprise', price: 'Custom', note: 'For large hospitality groups', accent: 'from-[#00d4ff] to-[#6c5cff]' },
            ].map((plan) => (
              <div key={plan.name} className="rounded-[1.4rem] border border-white/10 bg-[#121528] p-4">
                <div className={`mb-4 h-1.5 rounded-full bg-gradient-to-r ${plan.accent}`} />
                <h3 className="text-sm font-semibold text-white">{plan.name}</h3>
                <p className="mt-2 text-3xl font-bold text-white">{plan.price}</p>
                <p className="mt-2 text-sm text-white/65">{plan.note}</p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <Card className="border-white/10 bg-white/6 p-6">
          <p className="text-xs uppercase tracking-[0.28em] text-white/45">Testimonials</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Built for operators who care about experience</h2>
          <div className="mt-5 space-y-4">
            {[...Array(0)].map(() => null)}
            {testimonials.map((item) => (
              <div key={item.name} className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <p className="text-sm leading-6 text-white/72">“{item.quote}”</p>
                <p className="mt-3 text-sm font-semibold text-white">{item.name}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(255,77,157,0.18),transparent_25%),linear-gradient(180deg,rgba(17,20,35,0.96),rgba(10,12,20,0.96))] p-6">
          <p className="text-xs uppercase tracking-[0.28em] text-white/45">Call to action</p>
          <h2 className="mt-2 text-3xl font-semibold text-white">Start your {branding.platform_name} journey today</h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-white/70">Launch with the same backend and workflows, but a sharper brand that feels premium from the first tap.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {restaurant ? (
                <Link to={`/r/${restaurant.slug}${tableToken ? `?table=${tableToken}` : ''}`}>
                  <Button className="gap-2 px-6">Continue</Button>
                </Link>
              ) : (
                <Button className="gap-2 px-6" disabled>
                  Start now
                </Button>
              )}
              <a href="mailto:support@prestige.com" className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/8 px-6 py-3 text-sm font-semibold text-white/80 transition hover:bg-white/12 hover:text-white">
                <MessageCircleMore size={16} />
                Contact support
              </a>
            </div>
          </Card>
        </section>

        <footer className="flex flex-col gap-4 border-t border-white/10 py-6 text-sm text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-base font-semibold text-white">{branding.platform_name}</p>
            <p>Smart Menus. Happy Customers.</p>
          </div>
        <div className="flex flex-wrap items-center gap-4">
          <a href="#demo" className="transition hover:text-white">How it works</a>
          <a href="#demo" className="transition hover:text-white">Pricing</a>
          <a href="mailto:support@prestige.com" className="transition hover:text-white">Support</a>
        </div>
      </footer>
    </div>
  );
}
