import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartItem } from '../lib/types';
import { readJson, writeJson, removeKey } from '../lib/storage';
import { useRestaurantSession } from './restaurant-session';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  updateItemNotes: (productId: number, notes: string) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function cartKey(slug: string | null): string | null {
  return slug ? `tablio:cart:${slug}` : null;
}

export function CartProvider({ children }: { children: ReactNode }): JSX.Element {
  const { restaurant } = useRestaurantSession();
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const key = cartKey(restaurant?.slug ?? null);

    if (! key) {
      setItems([]);
      return;
    }

    setItems(readJson<CartItem[]>(key, []));
  }, [restaurant?.slug]);

  useEffect(() => {
    const key = cartKey(restaurant?.slug ?? null);

    if (! key) {
      return;
    }

    writeJson(key, items);
  }, [items, restaurant?.slug]);

  const value = useMemo<CartContextValue>(() => {
    const addItem: CartContextValue['addItem'] = (item) => {
      setItems((current) => {
        const quantity = item.quantity ?? 1;
        const existing = current.find((currentItem) => currentItem.productId === item.productId);

        if (existing) {
          return current.map((currentItem) => (
            currentItem.productId === item.productId
              ? { ...currentItem, quantity: currentItem.quantity + quantity }
              : currentItem
          ));
        }

        return [...current, { ...item, quantity }];
      });
    };

    const updateQuantity: CartContextValue['updateQuantity'] = (productId, quantity) => {
      setItems((current) => current
        .map((item) => (item.productId === productId ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0));
    };

    const updateItemNotes: CartContextValue['updateItemNotes'] = (productId, notes) => {
      setItems((current) => current
        .map((item) => (item.productId === productId ? { ...item, notes } : item)));
    };

    const removeItem: CartContextValue['removeItem'] = (productId) => {
      setItems((current) => current.filter((item) => item.productId !== productId));
    };

    const clearCart = () => {
      setItems([]);
      const key = cartKey(restaurant?.slug ?? null);
      if (key) {
        removeKey(key);
      }
    };

    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

    return { items, itemCount, subtotal, addItem, updateQuantity, updateItemNotes, removeItem, clearCart };
  }, [items, restaurant?.slug]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (! context) {
    throw new Error('useCart must be used within CartProvider');
  }

  return context;
}
