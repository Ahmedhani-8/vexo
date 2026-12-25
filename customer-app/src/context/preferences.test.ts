import { describe, expect, it } from 'vitest';
import { COPY } from './preferences';

describe('delivery checkout translations', () => {
  it('provides Arabic delivery labels', () => {
    expect(COPY.deliveryCheckout.ar).toBe('إتمام طلب التوصيل');
    expect(COPY.deliveryAddress.ar).toBe('عنوان التوصيل');
    expect(COPY.deliveryZone.ar).toBe('منطقة التوصيل');
    expect(COPY.selectDeliveryZone.ar).toBe('اختر منطقة التوصيل');
    expect(COPY.buildingFloorApartmentOptional.ar).toBe('العمارة / الطابق / الشقة (اختياري)');
    expect(COPY.deliveryNotes.ar).toBe('ملاحظات التوصيل');
    expect(COPY.deliveryFee.ar).toBe('رسوم التوصيل');
    expect(COPY.estimatedDeliveryTime.ar).toBe('وقت التوصيل المتوقع');
    expect(COPY.minimumOrder.ar).toBe('الحد الأدنى للطلب');
    expect(COPY.total.ar).toBe('الإجمالي');
    expect(COPY.previewPayment.ar).toBe('معاينة الدفع');
    expect(COPY.createOrder.ar).toBe('إنشاء الطلب');
    expect(COPY.back.ar).toBe('رجوع');
    expect(COPY.noDeliveryZonesAvailable.ar).toBe('لا توجد مناطق توصيل متاحة');
    expect(COPY.noDeliveryZonesYet.ar).toBe('لم يضف المطعم مناطق توصيل بعد.');
    expect(COPY.deliveryCurrentlyUnavailable.ar).toBe('خدمة التوصيل غير متاحة حاليًا.');
    expect(COPY.requiredField.ar).toBe('هذا الحقل مطلوب');
    expect(COPY.selectDeliveryZoneRequired.ar).toBe('يرجى اختيار منطقة التوصيل.');
    expect(COPY.enterDeliveryAddressRequired.ar).toBe('يرجى إدخال عنوان التوصيل.');
    expect(COPY.belowZoneMinimum.ar).toBe('قيمة الطلب أقل من الحد الأدنى المطلوب لهذه المنطقة.');
  });

  it('provides English delivery labels', () => {
    expect(COPY.deliveryCheckout.en).toBe('Delivery Checkout');
    expect(COPY.deliveryAddress.en).toBe('Delivery Address');
    expect(COPY.deliveryZone.en).toBe('Delivery Zone');
    expect(COPY.selectDeliveryZone.en).toBe('Select a delivery zone');
    expect(COPY.buildingFloorApartmentOptional.en).toBe('Building / Floor / Apartment (Optional)');
    expect(COPY.deliveryNotes.en).toBe('Delivery Notes');
    expect(COPY.deliveryFee.en).toBe('Delivery Fee');
    expect(COPY.estimatedDeliveryTime.en).toBe('Estimated Delivery Time');
    expect(COPY.minimumOrder.en).toBe('Minimum Order');
    expect(COPY.total.en).toBe('Total');
    expect(COPY.previewPayment.en).toBe('Preview payment');
    expect(COPY.createOrder.en).toBe('Create order');
    expect(COPY.back.en).toBe('Back');
    expect(COPY.noDeliveryZonesAvailable.en).toBe('No delivery zones available');
    expect(COPY.noDeliveryZonesYet.en).toBe('This restaurant has not added delivery zones yet.');
    expect(COPY.deliveryCurrentlyUnavailable.en).toBe('Delivery is currently unavailable.');
    expect(COPY.requiredField.en).toBe('Required field');
    expect(COPY.selectDeliveryZoneRequired.en).toBe('Please select a delivery zone.');
    expect(COPY.enterDeliveryAddressRequired.en).toBe('Please enter the delivery address.');
    expect(COPY.belowZoneMinimum.en).toBe('The order does not meet the minimum amount for this zone.');
  });

  it('does not mix English text inside Arabic delivery labels', () => {
    expect(COPY.deliveryCheckout.ar).not.toContain('Delivery');
    expect(COPY.deliveryAddress.ar).not.toContain('Address');
    expect(COPY.deliveryZone.ar).not.toContain('Zone');
    expect(COPY.deliveryFee.ar).not.toContain('Fee');
    expect(COPY.estimatedDeliveryTime.ar).not.toContain('Estimated');
    expect(COPY.minimumOrder.ar).not.toContain('Minimum');
  });

  it('does not mix Arabic text inside English delivery labels', () => {
    expect(COPY.deliveryCheckout.en).not.toContain('إتمام');
    expect(COPY.deliveryAddress.en).not.toContain('عنوان');
    expect(COPY.deliveryZone.en).not.toContain('منطقة');
    expect(COPY.estimatedDeliveryTime.en).not.toContain('وقت');
  });
});

describe('back to menu translations', () => {
  it('provides the Arabic label', () => {
    expect(COPY.backToMenu.ar).toBe('العودة للقائمة');
  });

  it('provides the English label', () => {
    expect(COPY.backToMenu.en).toBe('Back to menu');
  });

  it('does not mix languages', () => {
    expect(COPY.backToMenu.ar).not.toContain('Back');
    expect(COPY.backToMenu.en).not.toContain('العودة');
  });
});

describe('public delivery tracker translations', () => {
  it('provides English public tracker labels', () => {
    expect(COPY.deliveryPublicReceived.en).toBe('Order Received');
    expect(COPY.deliveryPublicOnTheWay.en).toBe('On the Way');
    expect(COPY.deliveryPublicDelivered.en).toBe('Delivered');
    expect(COPY.deliveryPublicRejected.en).toBe('Order Rejected');
  });

  it('provides Arabic public tracker labels', () => {
    expect(COPY.deliveryPublicReceived.ar).toBe('تم استلام الطلب');
    expect(COPY.deliveryPublicOnTheWay.ar).toBe('في الطريق');
    expect(COPY.deliveryPublicDelivered.ar).toBe('تم التوصيل');
    expect(COPY.deliveryPublicRejected.ar).toBe('تم رفض الطلب');
  });

  it('does not mix internal delivery words into public Arabic labels', () => {
    expect(COPY.deliveryPublicReceived.ar).not.toContain('سائق');
    expect(COPY.deliveryPublicOnTheWay.ar).not.toContain('استلم');
    expect(COPY.deliveryPublicDelivered.ar).not.toContain('فشل');
  });
});
