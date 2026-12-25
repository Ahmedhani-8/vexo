import { describe, expect, it } from 'vitest';
import { emptyCartDestination, restaurantCartUrl, restaurantMenuUrl } from './cart-navigation';

describe('empty-cart back-to-menu navigation', () => {
  it('navigates to the restaurant menu route, never checkout', () => {
    expect(emptyCartDestination('pizza-house')).toBe('/r/pizza-house');
    expect(emptyCartDestination('pizza-house')).not.toContain('checkout');
    expect(emptyCartDestination('pizza-house')).not.toContain('/cart');
    expect(emptyCartDestination('pizza-house')).not.toContain('/orders');
    expect(emptyCartDestination('pizza-house')).not.toContain('/status');
  });

  it('preserves the restaurant slug', () => {
    expect(emptyCartDestination('burger-bros')).toBe('/r/burger-bros');
    expect(restaurantMenuUrl('burger-bros')).toBe('/r/burger-bros');
    expect(restaurantCartUrl('burger-bros')).toBe('/r/burger-bros/cart');
  });

  it('preserves the table token when present', () => {
    expect(emptyCartDestination('pizza-house', 'tok-123')).toBe('/r/pizza-house?table=tok-123');
    expect(restaurantCartUrl('pizza-house', 'tok-123')).toBe('/r/pizza-house/cart?table=tok-123');
  });

  it('omits the table query when there is no token', () => {
    expect(emptyCartDestination('pizza-house', null)).toBe('/r/pizza-house');
    expect(emptyCartDestination('pizza-house', undefined)).toBe('/r/pizza-house');
    expect(restaurantCartUrl('pizza-house', null)).toBe('/r/pizza-house/cart');
  });

  it('keeps the empty-cart redirect on the same restaurant', () => {
    const slug = 'pizza-house';
    expect(restaurantCartUrl(slug)).toContain(`/r/${slug}/cart`);
    expect(emptyCartDestination(slug)).toContain(`/r/${slug}`);
    expect(restaurantCartUrl(slug)).not.toBe(emptyCartDestination(slug));
  });

  it('redirect target is the cart page, which is the safe empty-cart UI', () => {
    expect(restaurantCartUrl('pizza-house')).toBe('/r/pizza-house/cart');
    expect(restaurantCartUrl('pizza-house')).not.toContain('checkout');
  });
});
