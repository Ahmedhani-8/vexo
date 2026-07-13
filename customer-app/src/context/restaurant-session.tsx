import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { DiningTable, Restaurant, RestaurantSessionState } from '../lib/types';
import { readJson, writeJson, removeKey } from '../lib/storage';

const SESSION_KEY = 'tablio:restaurant-session';

type RestaurantSessionContextValue = RestaurantSessionState & {
  hydrated: boolean;
  setSession: (payload: { restaurant: Restaurant; table: DiningTable; tableToken: string }) => void;
  clearSession: () => void;
};

const RestaurantSessionContext = createContext<RestaurantSessionContextValue | null>(null);

const initialState: RestaurantSessionState = {
  restaurant: null,
  table: null,
  tableToken: null,
  direction: 'ltr',
};

export function RestaurantSessionProvider({ children }: { children: ReactNode }): JSX.Element {
  const [state, setState] = useState<RestaurantSessionState>(initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readJson<RestaurantSessionState>(SESSION_KEY, initialState);
    setState(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (! hydrated) {
      return;
    }

    writeJson(SESSION_KEY, state);
  }, [hydrated, state]);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    document.documentElement.dir = state.direction;
    document.documentElement.lang = state.restaurant?.default_locale ?? 'en';
  }, [state.direction, state.restaurant]);

  const value = useMemo<RestaurantSessionContextValue>(() => ({
    ...state,
    hydrated,
    setSession: ({ restaurant, table, tableToken }) => {
      setState({
        restaurant,
        table,
        tableToken,
        direction: restaurant.default_locale === 'ar' ? 'rtl' : 'ltr',
      });
    },
    clearSession: () => {
      setState(initialState);
      removeKey(SESSION_KEY);
    },
  }), [hydrated, state]);

  return <RestaurantSessionContext.Provider value={value}>{children}</RestaurantSessionContext.Provider>;
}

export function useRestaurantSession(): RestaurantSessionContextValue {
  const context = useContext(RestaurantSessionContext);

  if (! context) {
    throw new Error('useRestaurantSession must be used within RestaurantSessionProvider');
  }

  return context;
}
