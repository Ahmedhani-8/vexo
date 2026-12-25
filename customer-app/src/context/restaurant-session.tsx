import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DiningTable, OrderType, Restaurant, RestaurantSessionState } from '../lib/types';
import { readJson, writeJson, removeKey } from '../lib/storage';

const SESSION_KEY = 'vexo:restaurant-session';

type SessionPayload = {
  restaurant?: Restaurant;
  table?: DiningTable | null;
  tableToken?: string | null;
  orderType?: OrderType | null;
  entryChosen?: boolean;
};

type RestaurantSessionContextValue = RestaurantSessionState & {
  hydrated: boolean;
  setSession: (payload: SessionPayload) => void;
  clearSession: () => void;
};

const RestaurantSessionContext = createContext<RestaurantSessionContextValue | null>(null);

const initialState: RestaurantSessionState = {
  restaurant: null,
  table: null,
  tableToken: null,
  orderType: null,
  entryChosen: false,
  direction: 'ltr',
};

function hexToHsl(hex: string): [number, number, number] | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return null;
  const r = parseInt(result[1], 16) / 255;
  const g = parseInt(result[2], 16) / 255;
  const b = parseInt(result[3], 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function applyTheme(color?: string): void {
  const root = document.documentElement;
  const hex = color ?? '#FF9408';
  const hsl = hexToHsl(hex);
  if (!hsl) return;
  const [h, s, l] = hsl;
  root.style.setProperty('--brand-h', String(h));
  root.style.setProperty('--brand-s', `${s}%`);
  root.style.setProperty('--brand-l', `${l}%`);
  root.style.setProperty('--brand', `hsl(${h}, ${s}%, ${l}%)`);
  root.style.setProperty('--brand-light', `hsl(${h}, ${s}%, ${Math.min(l + 30, 95)}%)`);
  root.style.setProperty('--brand-dark', `hsl(${h}, ${s}%, ${Math.max(l - 20, 10)}%)`);
}

function clearTheme(): void {
  const root = document.documentElement;
  root.style.removeProperty('--brand-h');
  root.style.removeProperty('--brand-s');
  root.style.removeProperty('--brand-l');
  root.style.removeProperty('--brand');
  root.style.removeProperty('--brand-light');
  root.style.removeProperty('--brand-dark');
}

export function RestaurantSessionProvider({ children }: { children: ReactNode }): JSX.Element {
  const [state, setState] = useState<RestaurantSessionState>(initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readJson<RestaurantSessionState>(SESSION_KEY, initialState);
    setState({
      restaurant: stored.restaurant ?? null,
      table: stored.table ?? null,
      tableToken: stored.tableToken ?? null,
      orderType: stored.orderType === 'takeaway' || stored.orderType === 'delivery' || stored.orderType === 'dine_in' ? stored.orderType : null,
      entryChosen: stored.entryChosen ?? false,
      direction: stored.direction ?? 'ltr',
    });
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (! hydrated) {
      return;
    }

    writeJson(SESSION_KEY, state);
  }, [hydrated, state]);

  useEffect(() => {
    applyTheme(state.restaurant?.primary_color);
    return () => clearTheme();
  }, [state.restaurant?.primary_color]);

  const setSession = useCallback(({ restaurant, table, tableToken, orderType, entryChosen }: SessionPayload) => {
    setState((current) => {
      const nextRestaurant = restaurant ?? current.restaurant;
      const nextTable = table !== undefined ? table : current.table;
      const nextTableToken = tableToken !== undefined ? tableToken : current.tableToken;
      const nextOrderType = orderType ?? (nextTable || nextTableToken ? 'dine_in' : current.orderType ?? null);

      return {
        restaurant: nextRestaurant,
        table: nextTable,
        tableToken: nextTableToken,
        orderType: nextOrderType,
        entryChosen: entryChosen ?? current.entryChosen ?? false,
        direction: nextRestaurant?.default_locale === 'ar' ? 'rtl' : 'ltr',
      };
    });
  }, []);

  const clearSession = useCallback(() => {
    setState(initialState);
    removeKey(SESSION_KEY);
    clearTheme();
  }, []);

  const value = useMemo<RestaurantSessionContextValue>(() => ({
    ...state,
    hydrated,
    setSession,
    clearSession,
  }), [clearSession, hydrated, setSession, state]);

  return <RestaurantSessionContext.Provider value={value}>{children}</RestaurantSessionContext.Provider>;
}

export function useRestaurantSession(): RestaurantSessionContextValue {
  const context = useContext(RestaurantSessionContext);

  if (! context) {
    throw new Error('useRestaurantSession must be used within RestaurantSessionProvider');
  }

  return context;
}
