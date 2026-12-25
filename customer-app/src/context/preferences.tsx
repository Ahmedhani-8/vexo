import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRestaurantSession } from './restaurant-session';
import { readJson, writeJson } from '../lib/storage';

type ThemeMode = 'dark' | 'light';
type Locale = 'en' | 'ar';

type PreferenceState = {
  theme: ThemeMode;
  locale: Locale;
};

const STORAGE_KEY = 'vexo:preferences';

export const COPY = {
  cart: { en: 'Cart', ar: 'السلة' },
  reset: { en: 'Reset', ar: 'إعادة الضبط' },
  session: { en: 'Session', ar: 'الجلسة' },
  loading: { en: 'Loading...', ar: 'جارٍ التحميل...' },
  continue: { en: 'Continue', ar: 'متابعة' },
  exploreExperience: { en: 'Explore the experience', ar: 'استكشف التجربة' },
  scanQr: { en: 'Scan a QR code to begin', ar: 'امسح رمز QR للبدء' },
  searchPlaceholder: { en: 'Search dishes, drinks, or ingredients', ar: 'ابحث عن الأطباق أو المشروبات أو المكونات' },
  clearFilters: { en: 'Clear filters', ar: 'مسح الفلاتر' },
  noProductsFound: { en: 'No products found', ar: 'لم يتم العثور على منتجات' },
  noProductsHelp: { en: 'Try another search or category.', ar: 'جرّب بحثًا أو فئة أخرى.' },
  closeProduct: { en: 'Close product', ar: 'إغلاق المنتج' },
  browseMenu: { en: 'Browse menu', ar: 'تصفح القائمة' },
  productDetails: { en: 'Product details', ar: 'تفاصيل المنتج' },
  completePayment: { en: 'Complete payment', ar: 'إتمام الدفع' },
  paymentSuccessful: { en: 'Payment successful', ar: 'تم الدفع بنجاح' },
  orderSummary: { en: 'Order summary', ar: 'ملخص الطلب' },
  theme: { en: 'Theme', ar: 'المظهر' },
  language: { en: 'Language', ar: 'اللغة' },
  english: { en: 'English', ar: 'English' },
  arabic: { en: 'Arabic', ar: 'العربية' },
  lightMode: { en: 'Light', ar: 'فاتح' },
  darkMode: { en: 'Dark', ar: 'داكن' },
  noRestaurantSelected: { en: 'No restaurant selected', ar: 'لم يتم اختيار مطعم' },
  scanQrToStart: { en: 'Scan a QR code to start a restaurant session.', ar: 'امسح رمز QR لبدء جلسة المطعم.' },
  emptyCartTitle: { en: 'Your cart is empty', ar: 'سلتك فارغة' },
  emptyCartDesc: { en: 'Browse the menu and add your favorite items.', ar: 'تصفح القائمة وأضف عناصرك المفضلة.' },
  backToMenu: { en: 'Back to menu', ar: 'العودة للقائمة' },
  reviewSelection: { en: 'Review your selection', ar: 'مراجعة اختيارك' },
  continueToCheckout: { en: 'Continue to checkout', ar: 'متابعة للدفع' },
  remove: { en: 'Remove', ar: 'إزالة' },
  addNotesPlaceholder: { en: 'Add notes (e.g., no onions)', ar: 'أضف ملاحظات (مثلاً: بدون بصل)' },
  subtotal: { en: 'Subtotal', ar: 'المجموع الفرعي' },
  taxes: { en: 'Taxes', ar: 'الضرائب' },
  calculatedAtCheckout: { en: 'Calculated at checkout', ar: 'يُحسب عند الدفع' },
  table: { en: 'Table', ar: 'طاولة' },
  callWaiter: { en: 'Call waiter', ar: 'استدعاء النادل' },
  waiterCalled: { en: 'Waiter called', ar: 'تم استدعاء النادل' },
  waiterCallFailed: { en: 'Could not call the waiter. Try again.', ar: 'تعذر استدعاء النادل. حاول مرة أخرى.' },
  restaurant: { en: 'Restaurant', ar: 'مطعم' },
  checkout: { en: 'Checkout', ar: 'الدفع' },
  confirmTableOrder: { en: 'Confirm your table order', ar: 'تأكيد طلب الطاولة' },
  yourName: { en: 'Your name', ar: 'اسمك' },
  enterNamePlaceholder: { en: 'Enter your name', ar: 'أدخل اسمك' },
  phoneNumber: { en: 'Phone number', ar: 'رقم الهاتف' },
  invalidPhone: { en: 'Phone number must contain exactly 10 digits.', ar: 'رقم الجوال يجب أن يحتوي على 10 أرقام بالضبط.' },
  phonePlaceholder: { en: '05XXXXXXXX', ar: '059XXXXXXX' },
  orderNotes: { en: 'Order notes', ar: 'ملاحظات الطلب' },
  specialInstructionsPlaceholder: { en: 'Add any special instructions for the restaurant', ar: 'أضف أي تعليمات خاصة للمطعم' },
  createOrder: { en: 'Create order', ar: 'إنشاء الطلب' },
  summary: { en: 'Summary', ar: 'ملخص' },
  items: { en: 'Items', ar: 'العناصر' },
  serviceCharge: { en: 'Service charge', ar: 'رسوم الخدمة' },
  total: { en: 'Total', ar: 'الإجمالي' },
  checkoutPreview: { en: 'Checkout preview', ar: 'معاينة الدفع' },
  qty: { en: 'Qty', ar: 'الكمية' },
  mockPayment: { en: 'Mock payment', ar: 'دفع تجريبي' },
  mockDescription: { en: 'This is the production-safe mock payment layer.', ar: 'هذه طبقة الدفع التجريبية الآمنة للإنتاج.' },
  order: { en: 'Order', ar: 'الطلب' },
  paymentStatus: { en: 'Payment status', ar: 'حالة الدفع' },
  provider: { en: 'Provider', ar: 'مزوّد الدفع' },
  paymentCompleted: { en: 'Payment completed', ar: 'اكتمل الدفع' },
  payNow: { en: 'Pay now', ar: 'ادفع الآن' },
  restaurantPaymentNumber: { en: 'Restaurant payment number', ar: 'رقم الدفع الخاص بالمطعم' },
  transferPayment: { en: 'Pay by mobile transfer', ar: 'الدفع عبر تحويل جوال' },
  submitOrderAndPayment: { en: 'Submit order and payment proof', ar: 'إرسال الطلب وإثبات الدفع' },
  paymentAccountName: { en: 'Payment account name', ar: 'اسم حساب الدفع' },
  paymentPhone: { en: 'Payment phone number', ar: 'رقم جوال الدفع' },
  invalidPaymentPhone: { en: 'Payment phone number must contain exactly 10 digits.', ar: 'رقم جوال الدفع يجب أن يحتوي على 10 أرقام بالضبط.' },
  receiptImage: { en: 'Payment receipt image', ar: 'صورة إشعار الدفع' },
  chooseReceipt: { en: 'Choose receipt image', ar: 'اختر صورة الإشعار' },
  cashierPayment: { en: 'Pay at cashier', ar: 'الدفع عند الكاشير' },
  cashierDescription: { en: 'You can pay at the restaurant cashier to continue your order.', ar: 'يمكنك الدفع عند كاشير المطعم لمتابعة طلبك.' },
  manualPaymentSubmitted: { en: 'Payment details sent. The restaurant will confirm your payment.', ar: 'تم إرسال بيانات الدفع، وسيؤكد المطعم عملية الدفع.' },
  orderDetails: { en: 'Order details', ar: 'تفاصيل الطلب' },
  viewOrderStatus: { en: 'View order status', ar: 'عرض حالة الطلب' },
  orderReceived: { en: 'Your order has been received and sent to the restaurant.', ar: 'تم استلام طلبك وإرساله للمطعم.' },
  orderCreationFailed: { en: 'Unable to create the order. Please try again.', ar: 'تعذر إنشاء الطلب. يرجى المحاولة مرة أخرى.' },
  orderNumber: { en: 'Order number', ar: 'رقم الطلب' },
  status: { en: 'Status', ar: 'الحالة' },
  estimatedPrepTime: { en: 'Estimated prep time', ar: 'وقت التحضير المقدر' },
  min: { en: 'min', ar: 'دقيقة' },
  trackOrder: { en: 'Track order', ar: 'تتبع الطلب' },
  orderReceivedStep: { en: 'Order Received', ar: 'تم استلام الطلب' },
  confirmed: { en: 'Confirmed', ar: 'مؤكد' },
  preparing: { en: 'Preparing', ar: 'جارٍ التحضير' },
  ready: { en: 'Ready', ar: 'جاهز' },
  completed: { en: 'Completed', ar: 'مكتمل' },
  cancelled: { en: 'Cancelled', ar: 'ملغى' },
  liveStatus: { en: 'Live status', ar: 'الحالة المباشرة' },
  cancelledNotice: { en: 'This order has been cancelled.', ar: 'تم إلغاء هذا الطلب.' },
  orderItems: { en: 'Order items', ar: 'عناصر الطلب' },
  payment: { en: 'Payment', ar: 'الدفع' },
  refreshNow: { en: 'Refresh now', ar: 'تحديث الآن' },
  productNotFound: { en: 'Product not found', ar: 'المنتج غير موجود' },
  noImageAvailable: { en: 'No image available', ar: 'لا تتوفر صورة' },
  preparedFresh: { en: 'Prepared fresh for your table.', ar: 'يُحضّر طازجًا لطاولتك.' },
  minPrep: { en: 'min prep', ar: 'دقيقة تحضير' },
  addToCart: { en: 'Add to cart', ar: 'أضف للسلة' },
  addedToCart: { en: 'Added', ar: 'تمت الإضافة' },
  offers: { en: 'Offers', ar: 'العروض' },
  lateNightDeals: { en: 'Late Night Deals', ar: 'جوع آخر الليل' },
  lateNightChooseMeals: { en: 'Choose your meals from participating restaurants', ar: 'اختر وجباتك من المطاعم المشاركة' },
  lateNightDiscount: { en: 'off', ar: 'خصم' },
  lateNightAdd: { en: 'Add to Cart', ar: 'أضف إلى السلة' },
  lateNightMascot: { en: 'Late Night Deals', ar: 'جوع آخر الليل' },
  lateNightDescription: { en: 'A special deal selected for you tonight.', ar: 'عرض خاص مختار لك الليلة.' },
  lateNightEmpty: { en: 'No late night deals are available right now.', ar: 'لا توجد عروض جوع آخر الليل متاحة حالياً.' },
  lateNightAdded: { en: 'Deal added to cart.', ar: 'تمت إضافة العرض إلى السلة.' },
  openLateNightDeals: { en: 'Open Late Night Deals', ar: 'افتح جوع آخر الليل' },
  buyOffer: { en: 'Buy Offer', ar: 'شراء العرض' },
  surpriseMe: { en: '✨ Surprise Me', ar: '✨ فاجئني' },
  surpriseClickMe: { en: 'Surprise Me', ar: 'فاجئني' },
  openSurpriseMe: { en: 'Open Surprise Me', ar: 'افتح فاجئني' },
  dismissSurpriseMascot: { en: 'Hide Surprise Me mascot', ar: 'إخفاء شخصية فاجئني' },
  surpriseTitle: { en: 'Let PRESTIGE surprise you', ar: 'دع برستيج يفاجئك' },
  surpriseDescription: { en: 'Here is an offer chosen from this restaurant’s Surprise Me offers.', ar: 'إليك عرضًا مختارًا من عروض فاجئني لهذا المطعم.' },
  addOfferToCart: { en: 'Add to Cart', ar: 'أضف إلى السلة' },
  offerAdded: { en: 'Offer added to cart.', ar: 'تمت إضافة العرض إلى السلة.' },
  close: { en: 'Close', ar: 'إغلاق' },
  surpriseEmpty: { en: 'No surprise offers are available right now.', ar: 'لا توجد عروض مفاجآت متاحة حالياً.' },
  surpriseError: { en: 'Unable to get a suggestion right now. Please try again.', ar: 'تعذر الحصول على اقتراح حاليًا. حاول مرة أخرى.' },
  available: { en: 'Available', ar: 'متاح' },
  liveFiltered: { en: 'Live filtered from API', ar: 'تصفية مباشرة من API' },
  featured: { en: 'Featured', ar: 'مميز' },
  orderStatusPending: { en: 'Pending', ar: 'قيد الانتظار' },
  orderStatusConfirmed: { en: 'Confirmed', ar: 'مؤكد' },
  orderStatusPreparing: { en: 'Preparing', ar: 'قيد التحضير' },
  orderStatusReady: { en: 'Ready', ar: 'جاهز' },
  orderStatusCompleted: { en: 'Completed', ar: 'مكتمل' },
  orderStatusCancelled: { en: 'Cancelled', ar: 'ملغي' },
  orderStatusRejected: { en: 'Rejected', ar: 'مرفوض' },
  paymentStatusPending: { en: 'Awaiting payment', ar: 'بانتظار الدفع' },
  paymentStatusPaid: { en: 'Paid', ar: 'مدفوع' },
  paymentStatusFailed: { en: 'Payment failed', ar: 'فشل الدفع' },
  paymentStatusRefunded: { en: 'Refunded', ar: 'مسترد' },
  orderStatusLabel: { en: 'Order status', ar: 'حالة الطلب' },
  orderTypeLabel: { en: 'Order type', ar: 'نوع الطلب' },
  sourceLabel: { en: 'Source', ar: 'المصدر' },
  orderTypeDineIn: { en: 'Dine In', ar: 'داخل المطعم' },
  orderTypePickup: { en: 'Pickup', ar: 'استلام' },
  orderTypeDelivery: { en: 'Delivery', ar: 'توصيل' },
  sourceQr: { en: 'QR', ar: 'QR' },
  chooseOrderType: { en: 'How would you like to receive your order?', ar: 'كيف ترغب باستلام طلبك؟' },
  orderEntrySubtitle: { en: 'Choose the option that suits you.', ar: 'اختر الطريقة المناسبة لاستلام طلبك.' },
  dineInDesc: { en: 'Order from your table by scanning the QR code on it.', ar: 'اطلب من طاولتك عبر مسح رمز QR الموجود عليها.' },
  pickupDesc: { en: 'Order now and pick up your meal.', ar: 'اطلب الآن واستلم وجبتك.' },
  deliveryDesc: { en: 'We will deliver your order to the address you provide.', ar: 'سنقوم بتوصيل طلبك إلى العنوان الذي تُدخله.' },
  pickupTime: { en: 'Pickup time', ar: 'وقت الاستلام' },
  confirmPickupOrder: { en: 'Confirm your pickup order', ar: 'تأكيد طلب الاستلام' },
  pickupActive: { en: 'Pickup ordering is active. Order now for pickup.', ar: 'طلب الاستلام مفعّل. اطلب الآن للاستلام.' },
  deliveryActive: { en: 'Delivery ordering is active. Continue to enter your address.', ar: 'طلب التوصيل مفعّل. تابع لإدخال عنوانك.' },
  onlineOrderingUnavailable: { en: 'This restaurant is currently not accepting online orders.', ar: 'هذا المطعم لا يستقبل الطلبات الإلكترونية حالياً.' },
  changeOrderType: { en: 'Change order type', ar: 'تغيير نوع الطلب' },
  dineInScanPrompt: { en: 'Scan the QR code on your table to place your order.', ar: 'امسح رمز QR على طاولتك لتقديم طلبك.' },
  delivery: { en: 'Delivery', ar: 'توصيل' },
  deliveryCheckout: { en: 'Delivery Checkout', ar: 'إتمام طلب التوصيل' },
  deliveryAddress: { en: 'Delivery Address', ar: 'عنوان التوصيل' },
  deliveryAddressPlaceholder: { en: 'Example: Sea Street, near Al-Salam Mosque, Khan Younis', ar: 'مثال: شارع البحر، بجانب مسجد السلام، خان يونس' },
  deliveryZone: { en: 'Delivery Zone', ar: 'منطقة التوصيل' },
  deliveryLandmark: { en: 'Nearby landmark', ar: 'معلم قريب' },
  selectDeliveryZone: { en: 'Select a delivery zone', ar: 'اختر منطقة التوصيل' },
  buildingFloorApartment: { en: 'Building / Floor / Apartment', ar: 'العمارة / الطابق / الشقة' },
  buildingFloorApartmentOptional: { en: 'Building / Floor / Apartment (Optional)', ar: 'العمارة / الطابق / الشقة (اختياري)' },
  buildingFloorApartmentPlaceholder: { en: 'Example: Building 5, Floor 2, Apartment 7', ar: 'مثال: العمارة 5، الطابق 2، الشقة 7' },
  deliveryNotes: { en: 'Delivery Notes', ar: 'ملاحظات التوصيل' },
  deliveryNotesPlaceholder: { en: 'Add any delivery instructions', ar: 'اكتب أي ملاحظات خاصة بالتوصيل' },
  deliveryFee: { en: 'Delivery Fee', ar: 'رسوم التوصيل' },
  estimatedDeliveryTime: { en: 'Estimated Delivery Time', ar: 'وقت التوصيل المتوقع' },
  minimumOrder: { en: 'Minimum Order', ar: 'الحد الأدنى للطلب' },
  previewPayment: { en: 'Preview payment', ar: 'معاينة الدفع' },
  back: { en: 'Back', ar: 'رجوع' },
  noDeliveryZonesAvailable: { en: 'No delivery zones available', ar: 'لا توجد مناطق توصيل متاحة' },
  noDeliveryZonesYet: { en: 'This restaurant has not added delivery zones yet.', ar: 'لم يضف المطعم مناطق توصيل بعد.' },
  deliveryCurrentlyUnavailable: { en: 'Delivery is currently unavailable.', ar: 'خدمة التوصيل غير متاحة حاليًا.' },
  noDeliveryZonesInline: { en: 'No delivery zones are currently available. Please contact the restaurant or choose Pickup.', ar: 'لا توجد مناطق توصيل متاحة حاليًا. يرجى التواصل مع المطعم أو اختيار الاستلام.' },
  zonesLoadError: { en: 'Unable to load delivery zones. Please try again.', ar: 'تعذر تحميل مناطق التوصيل. حاول مرة أخرى.' },
  tryAgain: { en: 'Try again', ar: 'حاول مرة أخرى' },
  requiredField: { en: 'Required field', ar: 'هذا الحقل مطلوب' },
  selectDeliveryZoneRequired: { en: 'Please select a delivery zone.', ar: 'يرجى اختيار منطقة التوصيل.' },
  enterDeliveryAddressRequired: { en: 'Please enter the delivery address.', ar: 'يرجى إدخال عنوان التوصيل.' },
  belowZoneMinimum: { en: 'The order does not meet the minimum amount for this zone.', ar: 'قيمة الطلب أقل من الحد الأدنى المطلوب لهذه المنطقة.' },
  deliveryTracking: { en: 'Delivery', ar: 'التوصيل' },
  deliveryDriver: { en: 'Driver', ar: 'السائق' },
  deliveryStatusPending: { en: 'Waiting for a driver', ar: 'بانتظار سائق' },
  deliveryStatusAssigned: { en: 'Driver assigned', ar: 'تم تعيين السائق' },
  deliveryStatusPickedUp: { en: 'Picked up', ar: 'تم استلام الطلب' },
  deliveryStatusOutForDelivery: { en: 'Out for delivery', ar: 'قيد التوصيل' },
  deliveryStatusDelivered: { en: 'Delivered', ar: 'تم التوصيل' },
  deliveryStatusFailed: { en: 'Delivery failed', ar: 'فشل التوصيل' },
  deliveryStatusCancelled: { en: 'Delivery cancelled', ar: 'إلغاء التوصيل' },
  deliveryPublicReceived: { en: 'Order Received', ar: 'تم استلام الطلب' },
  deliveryPublicOnTheWay: { en: 'On the Way', ar: 'في الطريق' },
  deliveryPublicDelivered: { en: 'Delivered', ar: 'تم التوصيل' },
  deliveryPublicRejected: { en: 'Order Rejected', ar: 'تم رفض الطلب' },
} as const;

export type CopyKey = keyof typeof COPY;

type PreferenceContextValue = PreferenceState & {
  hydrated: boolean;
  dir: 'ltr' | 'rtl';
  isDark: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLocale: (locale: Locale) => void;
  t: (key: CopyKey) => string;
};

const PreferenceContext = createContext<PreferenceContextValue | null>(null);

function getInitialState(defaultLocale: Locale): PreferenceState {
  const stored = readJson<PreferenceState>(STORAGE_KEY, { theme: 'dark', locale: defaultLocale });
  return {
    theme: stored.theme === 'light' ? 'light' : 'dark',
    locale: stored.locale === 'ar' ? 'ar' : defaultLocale,
  };
}

export function PreferencesProvider({ children }: { children: ReactNode }): JSX.Element {
  const { restaurant } = useRestaurantSession();
  const defaultLocale = restaurant?.default_locale === 'ar' ? 'ar' : 'en';
  const [state, setState] = useState<PreferenceState>(() => getInitialState(defaultLocale));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readJson<PreferenceState>(STORAGE_KEY, { theme: 'dark', locale: defaultLocale });
    setState((current) => ({
      theme: current.theme,
      locale: stored.locale ?? current.locale ?? defaultLocale,
    }));
    setHydrated(true);
  }, [defaultLocale]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(STORAGE_KEY, state);
  }, [hydrated, state]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.theme;
    root.lang = state.locale;
  }, [state.locale, state.theme]);

  const value = useMemo<PreferenceContextValue>(() => ({
    ...state,
    hydrated,
    dir: 'ltr' as const,
    isDark: state.theme === 'dark',
    setTheme: (theme) => setState((current) => ({ ...current, theme })),
    toggleTheme: () => {
      const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.add('theme-switching');
      setState((current) => ({ ...current, theme: nextTheme }));
      window.setTimeout(() => document.documentElement.classList.remove('theme-switching'), 350);
    },
    setLocale: (locale) => setState((current) => ({ ...current, locale })),
    t: (key) => COPY[key][state.locale],
  }), [hydrated, state]);

  return <PreferenceContext.Provider value={value}>{children}</PreferenceContext.Provider>;
}

export function usePreferences(): PreferenceContextValue {
  const context = useContext(PreferenceContext);

  if (!context) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }

  return context;
}
