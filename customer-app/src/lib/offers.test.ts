import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COPY } from '../context/preferences';

const menu = readFileSync(new URL('../pages/MenuPage.tsx', import.meta.url),'utf8');
const cart = readFileSync(new URL('../context/cart.tsx', import.meta.url),'utf8');
const cartPage = readFileSync(new URL('../pages/CartPage.tsx', import.meta.url),'utf8');
const payment = readFileSync(new URL('../pages/PaymentPage.tsx', import.meta.url),'utf8');
const surprise = readFileSync(new URL('../components/layout/SurpriseMeDialog.tsx', import.meta.url),'utf8');

describe('restaurant offers customer flow',()=>{
 it('loads offers for the Surprise Me flow without rendering a separate menu section',()=>{expect(menu).toContain('getOffers(slug)');expect(menu).toContain('setOffers(activeOffers)');expect(menu).toContain('<SurpriseMascot />');expect(COPY.offers).toEqual({en:'Offers',ar:'العروض'});expect(COPY.buyOffer).toEqual({en:'Buy Offer',ar:'شراء العرض'});});
 it('adds one logical offer cart entry and quantity multiplies its authoritative price',()=>{expect(surprise).toContain("kind: 'offer'");expect(cart).toContain('offer:${item.offerId}');expect(cartPage).toContain('item.contents');expect(cartPage).toContain('item.price * item.quantity');});
 it('sends offer identity to payment flow instead of expanding component products',()=>{expect(payment).toContain('offer_id: item.offerId');expect(payment).not.toContain('item.contents.map');});
 it('renders an existing surprise offer with one add-to-cart action',()=>{expect(surprise).toContain('getSurpriseRecommendation');expect(surprise).toContain("t('addOfferToCart')");expect(surprise).not.toContain('suggestAnother');expect(surprise).not.toContain('surpriseBudget');});
});
