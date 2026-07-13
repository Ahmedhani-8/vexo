import { Navigate, Route, Routes } from 'react-router-dom';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { MenuPage } from './pages/MenuPage';
import { OrderStatusPage } from './pages/OrderStatusPage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { PaymentPage } from './pages/PaymentPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { QrEntryPage } from './pages/QrEntryPage';
import { LandingPage } from './pages/LandingPage';
import { AppShell } from './components/layout/AppShell';

function RestaurantRoutes(): JSX.Element {
  return (
    <AppShell>
      <Routes>
        <Route path="/r/:slug" element={<MenuPage />} />
        <Route path="/r/:slug/products/:productId" element={<ProductDetailsPage />} />
        <Route path="/r/:slug/cart" element={<CartPage />} />
        <Route path="/r/:slug/checkout" element={<CheckoutPage />} />
        <Route path="/r/:slug/orders/:orderNumber/payment" element={<PaymentPage />} />
        <Route path="/r/:slug/orders/:orderNumber/success" element={<OrderSuccessPage />} />
        <Route path="/r/:slug/orders/:orderNumber/status" element={<OrderStatusPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export default function App(): JSX.Element {
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/q/:token" element={<QrEntryPage />} />
        <Route path="/r/*" element={<RestaurantRoutes />} />
      </Routes>
    </>
  );
}
