import type { DiningTable, OrderType, Restaurant } from './types';

export type RestaurantSessionPatch = {
  restaurant: Restaurant;
  table: DiningTable | null;
  tableToken: string | null;
  orderType: OrderType | null;
  entryChosen: boolean;
};

export function buildPublicOrderingSession(restaurant: Restaurant): RestaurantSessionPatch {
  return {
    restaurant,
    table: null,
    tableToken: null,
    orderType: null,
    entryChosen: false,
  };
}

export function buildQrOrderingSession(restaurant: Restaurant, table: DiningTable): RestaurantSessionPatch {
  return {
    restaurant,
    table,
    tableToken: table.qr_token,
    orderType: 'dine_in',
    entryChosen: true,
  };
}

export function buildChoiceOrderingSession(orderType: Exclude<OrderType, 'dine_in'>): Pick<RestaurantSessionPatch, 'table' | 'tableToken' | 'orderType' | 'entryChosen'> {
  return {
    table: null,
    tableToken: null,
    orderType,
    entryChosen: true,
  };
}