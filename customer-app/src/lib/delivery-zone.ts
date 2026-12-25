import { formatEstimatedMinutes, formatMoney } from './format';
import type { DeliveryZone } from './types';

export interface DeliveryZoneOption {
  id: number;
  name: string;
  feeText: string;
  estimatedTimeText: string | null;
  minimumOrderText: string | null;
}

export function mapDeliveryZoneOptions(zones: DeliveryZone[], locale: 'en' | 'ar' = 'en'): DeliveryZoneOption[] {
  return zones.map((zone) => ({
    id: zone.id,
    name: zone.name,
    feeText: formatMoney(zone.fee),
    estimatedTimeText: zone.estimated_minutes != null ? formatEstimatedMinutes(zone.estimated_minutes, null, locale) : null,
    minimumOrderText: Number(zone.minimum_order_amount) > 0 ? formatMoney(zone.minimum_order_amount) : null,
  }));
}
