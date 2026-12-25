import { describe, expect, it } from 'vitest';
import { progressStep, deliveryProgressOrder, isSuccessStep, isRejectedStep, type OrderProgressInput } from './order-progress';

function delivery(input: Partial<OrderProgressInput>): OrderProgressInput {
  return { order_type: 'delivery', order_status: 'pending', delivery_status: 'pending', ...input };
}

describe('progressStep (delivery orders)', () => {
  it('maps kitchen order statuses to received', () => {
    expect(progressStep(delivery({ order_status: 'pending' }))).toBe('received');
    expect(progressStep(delivery({ order_status: 'confirmed' }))).toBe('received');
    expect(progressStep(delivery({ order_status: 'preparing' }))).toBe('received');
    expect(progressStep(delivery({ order_status: 'ready' }))).toBe('received');
  });

  it('maps early delivery statuses to received', () => {
    expect(progressStep(delivery({ delivery_status: 'pending' }))).toBe('received');
    expect(progressStep(delivery({ delivery_status: 'assigned' }))).toBe('received');
    expect(progressStep(delivery({ delivery_status: 'picked_up' }))).toBe('received');
  });

  it('maps out_for_delivery to on_the_way', () => {
    expect(progressStep(delivery({ delivery_status: 'out_for_delivery' }))).toBe('on_the_way');
  });

  it('maps delivered to delivered', () => {
    expect(progressStep(delivery({ delivery_status: 'delivered' }))).toBe('delivered');
  });

  it('maps cancelled and failed to rejected', () => {
    expect(progressStep(delivery({ delivery_status: 'cancelled' }))).toBe('rejected');
    expect(progressStep(delivery({ delivery_status: 'failed' }))).toBe('rejected');
    expect(progressStep(delivery({ order_status: 'cancelled' }))).toBe('rejected');
    expect(progressStep(delivery({ order_status: 'rejected' }))).toBe('rejected');
    expect(progressStep(delivery({ order_status: 'failed' }))).toBe('rejected');
  });

  it('gives rejected precedence over delivered', () => {
    expect(progressStep(delivery({ order_status: 'cancelled', delivery_status: 'delivered' }))).toBe('rejected');
    expect(progressStep(delivery({ order_status: 'rejected', delivery_status: 'delivered' }))).toBe('rejected');
    expect(progressStep(delivery({ delivery_status: 'failed', order_status: 'completed' }))).toBe('rejected');
  });
});

describe('progressStep (dine-in / pickup orders)', () => {
  it('maps kitchen order statuses to received', () => {
    for (const status of ['pending', 'confirmed', 'preparing', 'ready']) {
      expect(progressStep({ order_type: 'dine_in', order_status: status })).toBe('received');
      expect(progressStep({ order_type: 'takeaway', order_status: status })).toBe('received');
    }
  });

  it('maps completed to delivered', () => {
    expect(progressStep({ order_type: 'dine_in', order_status: 'completed' })).toBe('delivered');
    expect(progressStep({ order_type: 'takeaway', order_status: 'completed' })).toBe('delivered');
  });

  it('maps cancelled and failed to rejected', () => {
    expect(progressStep({ order_type: 'dine_in', order_status: 'cancelled' })).toBe('rejected');
    expect(progressStep({ order_type: 'takeaway', order_status: 'failed' })).toBe('rejected');
  });
});

describe('progressStep (unknown and edge states)', () => {
  it('falls back to received for unknown or missing statuses', () => {
    expect(progressStep({})).toBe('received');
    expect(progressStep({ order_status: null, delivery_status: null })).toBe('received');
    expect(progressStep({ order_status: 'whatever' })).toBe('received');
  });
});

describe('deliveryProgressOrder', () => {
  it('is exactly the public received -> on the way -> delivered order', () => {
    expect(deliveryProgressOrder).toEqual(['received', 'on_the_way', 'delivered']);
  });

  it('never includes the rejected terminal step', () => {
    expect(deliveryProgressOrder).not.toContain('rejected');
  });
});

describe('isSuccessStep', () => {
  it('is true for every in-progress public step', () => {
    expect(isSuccessStep('received')).toBe(true);
    expect(isSuccessStep('on_the_way')).toBe(true);
    expect(isSuccessStep('delivered')).toBe(true);
  });

  it('is false for the rejected terminal step', () => {
    expect(isSuccessStep('rejected')).toBe(false);
  });
});

describe('isRejectedStep', () => {
  it('is true only for the rejected terminal step', () => {
    expect(isRejectedStep('rejected')).toBe(true);
    expect(isRejectedStep('received')).toBe(false);
    expect(isRejectedStep('on_the_way')).toBe(false);
    expect(isRejectedStep('delivered')).toBe(false);
  });
});

describe('public labels are fully covered by the tracker', () => {
  it('labels every step in deliveryProgressOrder plus the terminal step', () => {
    const labels = ['received', 'on_the_way', 'delivered', 'rejected'];
    expect(labels).toEqual([...deliveryProgressOrder, 'rejected']);
  });
});
