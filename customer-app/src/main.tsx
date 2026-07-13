import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles/index.css';
import { RestaurantSessionProvider } from './context/restaurant-session';
import { CartProvider } from './context/cart';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <RestaurantSessionProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </RestaurantSessionProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
