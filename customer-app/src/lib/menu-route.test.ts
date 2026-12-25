import { describe, expect, it } from 'vitest';
import type { RestaurantSessionState, Restaurant, DiningTable } from './types';
import { initializeMenuRouteSession } from './menu-route';
import { buildChoiceOrderingSession } from './restaurant-session-routing';

const restaurant = {
  id: 1,
  owner_user_id: 1,
  name: 'Pizza House',
  slug: 'pizza-house',
  logo_path: null,
  logo_url: null,
  phone: null,
  email: null,
  address: null,
  city: null,
  country: null,
  currency: 'ILS',
  timezone: 'UTC',
  default_locale: 'en',
  is_active: true,
} as Restaurant;

const table = {
  id: 7,
  restaurant_id: 1,
  table_number: 12,
  name: 'Patio',
  capacity: 4,
  status: 'available',
  qr_token: 'qr-token-123',
  is_active: true,
} as DiningTable;

const staleSession: RestaurantSessionState = {
  restaurant,
  table,
  tableToken: table.qr_token,
  orderType: 'takeaway',
  entryChosen: true,
  direction: 'ltr',
};

describe('initializeMenuRouteSession', () => {
  it('resets stale public session state to the entry screen', () => {
    const result = initializeMenuRouteSession({
      restaurant,
      tableTokenFromQuery: null,
      qrTable: null,
      persistedSession: staleSession,
    });

    expect(result.mode).toBe('public');
    expect(result.session).toMatchObject({
      restaurant,
      table: null,
      tableToken: null,
      orderType: null,
      entryChosen: false,
    });
  });

  it('uses qr table context when a table token is present', () => {
    const result = initializeMenuRouteSession({
      restaurant,
      tableTokenFromQuery: table.qr_token,
      qrTable: table,
      persistedSession: staleSession,
    });

    expect(result.mode).toBe('qr');
    expect(result.session).toMatchObject({
      restaurant,
      table,
      tableToken: table.qr_token,
      orderType: 'dine_in',
      entryChosen: true,
    });
  });

  it('creates a pickup choice session without stale table data', () => {
    expect(buildChoiceOrderingSession('takeaway')).toMatchObject({
      table: null,
      tableToken: null,
      orderType: 'takeaway',
      entryChosen: true,
    });
  });

  it('creates a delivery choice session without stale table data', () => {
    expect(buildChoiceOrderingSession('delivery')).toMatchObject({
      table: null,
      tableToken: null,
      orderType: 'delivery',
      entryChosen: true,
    });
  });
});
