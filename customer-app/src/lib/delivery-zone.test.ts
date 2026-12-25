import { describe, expect, it } from 'vitest';
import { mapDeliveryZoneOptions } from './delivery-zone';
import type { DeliveryZone } from './types';

const zones = [
  { id: 1, name: 'Al Balad', fee: 15, minimum_order_amount: 50, estimated_minutes: 30 },
  { id: 2, name: 'Al Mawasi', fee: 20, minimum_order_amount: 0, estimated_minutes: null },
] as DeliveryZone[];

describe('mapDeliveryZoneOptions', () => {
  it('maps name, formatted fee, estimated time and minimum order', () => {
    const options = mapDeliveryZoneOptions(zones, 'en');

    expect(options[0]).toMatchObject({
      id: 1,
      name: 'Al Balad',
      feeText: '₪15.00',
      estimatedTimeText: 'Approximately 30 min',
      minimumOrderText: '₪50.00',
    });
  });

  it('localizes the estimated time', () => {
    const options = mapDeliveryZoneOptions(zones, 'ar');
    expect(options[0].estimatedTimeText).toBe('30 دقيقة تقريبًا');
  });

  it('hides the estimated time row when a zone has no estimate', () => {
    const options = mapDeliveryZoneOptions(zones, 'en');
    expect(options[1].estimatedTimeText).toBeNull();
  });

  it('hides the minimum order row when the minimum is zero', () => {
    const options = mapDeliveryZoneOptions(zones, 'en');
    expect(options[1].minimumOrderText).toBeNull();
  });

  it('never leaks raw malformed values', () => {
    const options = mapDeliveryZoneOptions(zones, 'en');
    expect(options[0].estimatedTimeText).not.toContain('~');
    expect(options[0].feeText).not.toContain('min');
  });
});
