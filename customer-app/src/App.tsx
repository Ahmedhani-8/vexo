import { Navigate, Route, Routes } from 'react-router-dom';
import { CartPage } from './pages/CartPage';
import { MenuPage } from './pages/MenuPage';
import { OrderStatusPage } from './pages/OrderStatusPage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { PaymentPage } from './pages/PaymentPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { QrEntryPage } from './pages/QrEntryPage';
import { LateNightPage } from './pages/LateNightPage';
import { HomeProjectPage } from './pages/HomeProjectPage';
import { LandingPage } from './pages/LandingPage';
import { AppShell } from './components/layout/AppShell';
import { useRestaurantSession } from './context/restaurant-session';

function HomeRedirect(): JSX.Element | null {
  const { hydrated, restaurant, tableToken } = useRestaurantSession();

  if (!hydrated) {
    return null;
  }

  if (!restaurant) {
    return <LandingPage />;
  }

  return <Navigate to={`/r/${restaurant.slug}${tableToken ? `?table=${tableToken}` : ''}`} replace />;
}

export default function App(): JSX.Element {
  return (
    <div className="vexo-app min-h-screen">
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/late-night" element={<AppShell><LateNightPage /></AppShell>} />
        <Route path="/home-project" element={<AppShell><HomeProjectPage /></AppShell>} />
        <Route path="/late-night/cart" element={<AppShell><CartPage /></AppShell>} />
        <Route path="/home-project/cart" element={<AppShell><CartPage /></AppShell>} />
        <Route path="/late-night/payment" element={<AppShell><PaymentPage /></AppShell>} />
        <Route path="/home-project/payment" element={<AppShell><PaymentPage /></AppShell>} />
        <Route path="/home-project/orders/:orderNumber/success" element={<AppShell><OrderSuccessPage /></AppShell>} />
        <Route path="/home-project/orders/:orderNumber/status" element={<AppShell><OrderStatusPage /></AppShell>} />
        <Route path="/late-night/orders/:orderNumber/success" element={<AppShell><OrderSuccessPage /></AppShell>} />
        <Route path="/late-night/orders/:orderNumber/status" element={<AppShell><OrderStatusPage /></AppShell>} />
        <Route path="/q/:token" element={<QrEntryPage />} />
        <Route path="/r/:slug" element={<AppShell><MenuPage /></AppShell>} />
        <Route path="/r/:slug/products/:productSlug" element={<AppShell><ProductDetailsPage /></AppShell>} />
        <Route path="/r/:slug/cart" element={<AppShell><CartPage /></AppShell>} />
        <Route path="/r/:slug/payment" element={<AppShell><PaymentPage /></AppShell>} />
        <Route path="/r/:slug/checkout" element={<AppShell><PaymentPage /></AppShell>} />
        <Route path="/r/:slug/orders/:orderNumber/payment" element={<AppShell><PaymentPage /></AppShell>} />
        <Route path="/r/:slug/orders/:orderNumber/success" element={<AppShell><OrderSuccessPage /></AppShell>} />
        <Route path="/r/:slug/orders/:orderNumber/status" element={<AppShell><OrderStatusPage /></AppShell>} />
      </Routes>
    </div>
  );
}
