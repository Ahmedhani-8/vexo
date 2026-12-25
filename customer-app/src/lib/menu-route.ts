import type { DiningTable, Restaurant, RestaurantSessionState } from './types';
import { buildPublicOrderingSession, buildQrOrderingSession } from './restaurant-session-routing';

export type MenuRouteState = {
  mode: 'qr' | 'public';
  session: ReturnType<typeof buildPublicOrderingSession> | ReturnType<typeof buildQrOrderingSession>;
};

type MenuRouteInput = {
  restaurant: Restaurant;
  tableTokenFromQuery: string | null;
  qrTable: DiningTable | null;
  persistedSession: RestaurantSessionState | null;
};

export function initializeMenuRouteSession({ restaurant, tableTokenFromQuery, qrTable }: MenuRouteInput): MenuRouteState {
  if (tableTokenFromQuery && qrTable) {
    return {
      mode: 'qr',
      session: buildQrOrderingSession(restaurant, qrTable),
    };
  }

  return {
    mode: 'public',
    session: buildPublicOrderingSession(restaurant),
  };
}