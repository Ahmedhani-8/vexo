import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CartItem } from '../lib/types';
import { readJson, writeJson, removeKey } from '../lib/storage';
import { useRestaurantSession } from './restaurant-session';
import { useLocation } from 'react-router-dom';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  cartPulse: number;
  lastAddedItem: string | null;
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  updateQuantity: (itemKey: string, quantity: number) => void;
  updateItemNotes: (itemKey: string, notes: string) => void;
  removeItem: (itemKey: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
export const cartItemKey = (item: Pick<CartItem, 'productId'|'offerId'|'lateNightDealId'>): string => item.offerId ? `offer:${item.offerId}` : item.lateNightDealId ? `late-night:${item.lateNightDealId}` : `product:${item.productId}`;

function cartKey(slug: string | null, tableToken: string | null, lateNight: boolean): string | null {
  if (lateNight) {
    return 'vexo:cart:late-night';
  }

  if (!slug) {
    return null;
  }

  const scope = tableToken ? `table:${encodeURIComponent(tableToken)}` : 'public';
  return `vexo:cart:${encodeURIComponent(slug)}:${scope}`;
}

export function CartProvider({ children }: { children: ReactNode }): JSX.Element {
  const { restaurant, tableToken } = useRestaurantSession();
  const location = useLocation();
  const lateNight = location.pathname.startsWith('/late-night');
  const homeProject = location.pathname.startsWith('/home-project');
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartPulse, setCartPulse] = useState(0);
  const [lastAddedItem, setLastAddedItem] = useState<string | null>(null);
  const loadedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const key = homeProject
      ? 'vexo:cart:home-project'
      : cartKey(restaurant?.slug ?? null, tableToken, lateNight);

    if (! key) {
      loadedKeyRef.current = null;
      setItems([]);
      return;
    }

    loadedKeyRef.current = key;
    setItems(readJson<CartItem[]>(key, []));
  }, [homeProject, lateNight, restaurant?.slug, tableToken]);

  useEffect(() => {
    const key = homeProject
      ? 'vexo:cart:home-project'
      : cartKey(restaurant?.slug ?? null, tableToken, lateNight);

    if (! key || loadedKeyRef.current !== key) {
      return;
    }

    writeJson(key, items);
  }, [homeProject, items, lateNight, restaurant?.slug, tableToken]);

  const value = useMemo<CartContextValue>(() => {
    const addItem: CartContextValue['addItem'] = (item) => {
      setCartPulse((current) => current + 1);
      setLastAddedItem(item.name);
      setItems((current) => {
        const quantity = item.quantity ?? 1;
        const addingLateNight = Boolean(item.lateNightDealId);
        const currentLateNight = current.length > 0 && Boolean(current[0].lateNightDealId);
        if (current.length > 0 && addingLateNight !== currentLateNight) {
          return [{ ...item, quantity }];
        }
        const key = cartItemKey(item);
        const existing = current.find((currentItem) => cartItemKey(currentItem) === key);

        if (existing) {
          const nextQuantity = existing.quantity + quantity;
          return current.map((currentItem) => (
            cartItemKey(currentItem) === key
              ? { ...currentItem, quantity: existing.maxQuantity ? Math.min(existing.maxQuantity, nextQuantity) : nextQuantity }
              : currentItem
          ));
        }

        return [...current, { ...item, quantity }];
      });
    };

    const updateQuantity: CartContextValue['updateQuantity'] = (itemKey, quantity) => {
      setItems((current) => current
        .map((item) => (cartItemKey(item) === itemKey ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0));
    };

    const updateItemNotes: CartContextValue['updateItemNotes'] = (itemKey, notes) => {
      setItems((current) => current
        .map((item) => (cartItemKey(item) === itemKey ? { ...item, notes } : item)));
    };

    const removeItem: CartContextValue['removeItem'] = (itemKey) => {
      setItems((current) => current.filter((item) => cartItemKey(item) !== itemKey));
    };

    const clearCart = () => {
      setItems([]);
      const key = homeProject
        ? 'vexo:cart:home-project'
        : cartKey(restaurant?.slug ?? null, tableToken, lateNight);
      if (key) {
        removeKey(key);
      }
    };

    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return { items, itemCount, subtotal, cartPulse, lastAddedItem, addItem, updateQuantity, updateItemNotes, removeItem, clearCart };
  }, [cartPulse, homeProject, items, lastAddedItem, lateNight, restaurant?.slug, tableToken]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (! context) {
    throw new Error('useCart must be used within CartProvider');
  }

  return context;
}
