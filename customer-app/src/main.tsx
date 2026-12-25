import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles/index.css';
import { RestaurantSessionProvider } from './context/restaurant-session';
import { CartProvider } from './context/cart';
import { PreferencesProvider } from './context/preferences';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <RestaurantSessionProvider>
        <PreferencesProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </PreferencesProvider>
      </RestaurantSessionProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
