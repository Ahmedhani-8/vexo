import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { LoaderCircle, CreditCard, Upload } from 'lucide-react';
import { ApiError, confirmPayment, createHomeProjectOrder, createLateNightOrder, createOrder, createTakeawayOrder, getPublicDeliverySettings, getHomeProjectFeed, getOrder, initializePayment, submitManualPayment } from '../lib/api';
import type { CheckoutPayload, DeliveryZone, Order, Payment, PaymentMethod } from '../lib/types';
import { useRestaurantSession } from '../context/restaurant-session';
import { useCart } from '../context/cart';
import { usePreferences } from '../context/preferences';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { formatMoney } from '../lib/format';
import { paymentStatusLabel } from '../lib/status-labels';
import { DeliveryZoneSelect } from '../components/ui/DeliveryZoneSelect';
import { useLocation } from 'react-router-dom';

export function PaymentPage(): JSX.Element {
  const { slug, orderNumber: routeOrderNumber } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { restaurant, orderType } = useRestaurantSession();
  const { items, subtotal, clearCart } = useCart();
  const { t } = usePreferences();
  const [order, setOrder] = useState<Order | null>(null);
  const [activeOrderNumber, setActiveOrderNumber] = useState(routeOrderNumber);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accountName, setAccountName] = useState('');
  const [paymentPhone, setPaymentPhone] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);
  const [orderNotes, setOrderNotes] = useState('');
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [pickupAt, setPickupAt] = useState('');
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [deliveryZoneId, setDeliveryZoneId] = useState<number | ''>('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryLandmark, setDeliveryLandmark] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [deliveryPaymentChoice, setDeliveryPaymentChoice] = useState<'now' | 'cash'>('now');
  const [paymentRestaurantSlug, setPaymentRestaurantSlug] = useState<string | null>(null);
  const paymentRestaurantSlugRef = useRef<string | null>(null);

  const isLateNightRoute = location.pathname.startsWith('/late-night');
  const isHomeProjectRoute = location.pathname.startsWith('/home-project');
  const lateNightRestaurantSlug = items[0]?.restaurantSlug ?? paymentRestaurantSlug ?? paymentRestaurantSlugRef.current;
  const currentSlug = isLateNightRoute
    ? lateNightRestaurantSlug
    : slug ?? restaurant?.slug ?? lateNightRestaurantSlug;
  const tableToken = searchParams.get('table');
  const orderNumber = activeOrderNumber;
  const isNewOrder = !order;
  const effectiveOrderType = isLateNightRoute || isHomeProjectRoute ? 'delivery' : orderType ?? (tableToken ? 'dine_in' : null);
  const isLateNightOrder = searchParams.get('late_night') === '1'
    || (items.length > 0 && items.every((item) => Boolean(item.lateNightDealId)));
  const hasInvalidPhone = paymentPhone.trim().length > 0 && !/^[0-9٠-٩]{10}$/.test(paymentPhone.trim());

  const createNewOrder = async (): Promise<Order | null> => {
    if (!currentSlug || items.length === 0 || creatingOrder) return null;
    const payload: CheckoutPayload = {
      customer_name: accountName.trim(),
      phone: paymentPhone.trim(),
      table_token: tableToken ?? undefined,
      order_type: effectiveOrderType ?? undefined,
      pickup_at: effectiveOrderType === 'takeaway' && pickupAt
        ? new Date(pickupAt).toISOString()
        : undefined,
      delivery_zone_id: effectiveOrderType === 'delivery' && deliveryZoneId ? deliveryZoneId : undefined,
      delivery_address: effectiveOrderType === 'delivery' ? deliveryAddress.trim() : undefined,
      delivery_landmark: effectiveOrderType === 'delivery' ? deliveryLandmark.trim() || undefined : undefined,
      delivery_notes: effectiveOrderType === 'delivery' ? deliveryNotes.trim() || undefined : undefined,
      payment_method: effectiveOrderType === 'delivery' ? (deliveryPaymentChoice === 'cash' ? (isHomeProjectRoute ? 'cash' : 'cash_on_delivery') : (isHomeProjectRoute ? 'manual_payment' : 'transfer')) : undefined,
      notes: orderNotes.trim() || undefined,
      items: items.map((item) => ({
        product_id: item.productId,
        offer_id: item.offerId,
        late_night_deal_id: item.lateNightDealId,
        quantity: item.quantity,
        notes: item.notes,
      })),
    };
    try {
      setCreatingOrder(true);
      setError(null);
      const createdOrders = isHomeProjectRoute
        ? await (async () => {
          const feed = await getHomeProjectFeed();
          const projectByProductId = new Map(
            feed.map((product) => [product.id, product.restaurant?.slug ?? ''])
          );
          const groupedItems = new Map<string, typeof payload.items>();

          for (const item of payload.items) {
            const cartItem = items.find((candidate) => candidate.productId === item.product_id);
            const projectSlug = cartItem?.restaurantSlug ?? projectByProductId.get(item.product_id ?? 0) ?? '';
            if (!projectSlug) {
              throw new Error('تعذر تحديد المشروع المنزلي لأحد المنتجات.');
            }
            const projectItems = groupedItems.get(projectSlug) ?? [];
            projectItems.push(item);
            groupedItems.set(projectSlug, projectItems);
          }

          const orders = await Promise.all(
            Array.from(groupedItems.entries()).map(([projectSlug, projectItems]) =>
              createHomeProjectOrder({
                ...payload,
                project_slug: projectSlug,
                items: projectItems,
                account_name: accountName.trim(),
                payment_phone: paymentPhone.trim(),
                receipt,
              })
            )
          );
          return orders;
        })()
        : isLateNightRoute
        ? [await createLateNightOrder(payload)]
        : payload.order_type === 'takeaway'
        ? [await createTakeawayOrder(currentSlug, payload)]
        : [await createOrder(currentSlug, payload)];
      const created = createdOrders[0];
      const sourceRestaurantSlug = items[0]?.restaurantSlug ?? currentSlug;
      paymentRestaurantSlugRef.current = sourceRestaurantSlug;
      setPaymentRestaurantSlug(sourceRestaurantSlug);
      clearCart();
      setActiveOrderNumber(created.order_number);
      setOrder(created);
      if (!isHomeProjectRoute && created.order_type !== 'dine_in' && deliveryPaymentChoice !== 'cash') {
        const initialized = await initializePayment(sourceRestaurantSlug ?? currentSlug, created.order_number, 'mock', { metadata: tableToken ? { table_token: tableToken } : undefined });
        setPayment(initialized);
      }
      return created;
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        const validationMessage = requestError.errors
          ? Object.values(requestError.errors).flat()[0]
          : null;
        setError(validationMessage ?? requestError.message);
      } else {
        setError(t('orderCreationFailed'));
      }
    } finally {
      setCreatingOrder(false);
    }
    return null;
  };

  useEffect(() => {
    setPaymentMethods(restaurant?.payment_methods ?? restaurant?.settings?.payment_methods ?? []);
  }, [restaurant]);

  useEffect(() => {
    const load = async () => {
      if (! currentSlug) {
        setLoading(false);
        return;
      }

      try {
        if (!activeOrderNumber) {
          setLoading(false);
          return;
        }
        const orderResponse = await getOrder(currentSlug, activeOrderNumber);
        setOrder(orderResponse);
        if (orderResponse.order_type !== 'dine_in') {
          const initialized = await initializePayment(currentSlug, activeOrderNumber, 'mock', { metadata: tableToken ? { table_token: tableToken } : undefined });
          setPayment(initialized);
        }
      } catch (loadError) {
        setError(loadError instanceof ApiError ? loadError.message : 'Unable to load payment screen.');
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [currentSlug, activeOrderNumber, tableToken]);

  useEffect(() => {
    if ((!currentSlug && !isLateNightRoute) || effectiveOrderType !== 'delivery') {
      setDeliveryZones([]);
      return;
    }

    const zonesRequest = getPublicDeliverySettings().then((settings) => {
      setPaymentMethods(settings.payment_methods);
      return settings.zones;
    });
    void zonesRequest.then(setDeliveryZones).catch((requestError) => {
      setError(requestError instanceof ApiError ? requestError.message : 'Unable to load delivery zones.');
    });
  }, [currentSlug, effectiveOrderType, isLateNightOrder]);

  useEffect(() => {
    if (deliveryZoneId !== '' && !deliveryZones.some((zone) => zone.id === deliveryZoneId)) {
      setDeliveryZoneId('');
    }
  }, [deliveryZones, deliveryZoneId]);

  const handleConfirm = async () => {
    if (!currentSlug) {
      return;
    }

    try {
      setProcessing(true);
      if (!accountName.trim() || !paymentPhone.trim()) {
        setError(t('requiredField'));
        setProcessing(false);
        return;
      }
      if (hasInvalidPhone) {
        setError(t(effectiveOrderType === 'dine_in' ? 'invalidPaymentPhone' : 'invalidPhone'));
        setProcessing(false);
        return;
      }
      let targetOrderNumber = orderNumber;
      let createdOrder: Order | null = null;
      if (!targetOrderNumber) {
        createdOrder = await createNewOrder();
        targetOrderNumber = createdOrder?.order_number;
        if (!targetOrderNumber) {
          return;
        }
      }
      const confirmed = await confirmPayment(currentSlug, targetOrderNumber, 'mock', { reference: payment?.provider_reference ?? undefined });
      setPayment(confirmed);
      navigate(isLateNightRoute || isHomeProjectRoute
        ? `${isHomeProjectRoute ? '/home-project' : '/late-night'}/orders/${targetOrderNumber}/success?restaurant=${encodeURIComponent(paymentRestaurantSlug ?? currentSlug ?? '')}`
        : `/r/${currentSlug}/orders/${targetOrderNumber}/success${tableToken ? `?table=${tableToken}` : ''}`);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Unable to confirm payment.');
    } finally {
      setProcessing(false);
    }
  };

  const submitManual = async () => {
    if (! currentSlug || processing) return;
    if (effectiveOrderType === 'takeaway' && isNewOrder && !pickupAt) {
      setError(t('requiredField'));
      return;
    }
    if (!accountName.trim() || !paymentPhone.trim() || !receipt) {
      setError(t('requiredField'));
      return;
    }
    if (hasInvalidPhone) {
      setError(t('invalidPaymentPhone'));
      return;
    }
    if (effectiveOrderType === 'delivery' && (!deliveryZoneId || !deliveryAddress.trim())) {
      setError(t('requiredField'));
      return;
    }
    if (effectiveOrderType === 'delivery' && !deliveryMinimumMet) {
      setError(t('minimumOrder'));
      return;
    }

    try {
      setProcessing(true);
      setError(null);
      if (isNewOrder && (!accountName.trim() || !paymentPhone.trim())) {
        setError(t('requiredField'));
        return;
      }
      let targetOrderNumber = orderNumber;
      let createdOrder: Order | null = null;
      if (!targetOrderNumber) {
        createdOrder = await createNewOrder();
        targetOrderNumber = createdOrder?.order_number;
        if (!targetOrderNumber) {
          return;
        }
      }
      if (isHomeProjectRoute) {
        navigate(`/home-project/orders/${targetOrderNumber}/success?restaurant=${encodeURIComponent(paymentRestaurantSlug ?? currentSlug ?? '')}`);
        return;
      }
      const paymentSlug = isLateNightRoute
        ? (items[0]?.restaurantSlug ?? paymentRestaurantSlug ?? paymentRestaurantSlugRef.current)
        : currentSlug;
      if (!paymentSlug) {
        setError(t('orderCreationFailed'));
        return;
      }
      await submitManualPayment(paymentSlug, targetOrderNumber, {
        payment_method: 'transfer',
        account_name: accountName,
        payment_phone: paymentPhone,
        receipt,
      });
      navigate(isLateNightRoute || isHomeProjectRoute
        ? `${isHomeProjectRoute ? '/home-project' : '/late-night'}/orders/${targetOrderNumber}/success?restaurant=${encodeURIComponent(paymentSlug)}`
        : `/r/${currentSlug}/orders/${targetOrderNumber}/success${tableToken ? `?table=${tableToken}` : ''}`);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : t('orderCreationFailed'));
    } finally {
      setProcessing(false);
    }
  };

  const submitCashOnDelivery = async () => {
    if (!currentSlug || processing) return;
    if (!accountName.trim() || !paymentPhone.trim() || hasInvalidPhone) {
      setError(t('requiredField'));
      return;
    }
    if (effectiveOrderType === 'delivery' && (!deliveryZoneId || !deliveryAddress.trim() || !deliveryMinimumMet)) {
      setError(t('requiredField'));
      return;
    }

    try {
      setProcessing(true);
      setError(null);
      const created = await createNewOrder();
      if (created) {
        navigate(isLateNightRoute || isHomeProjectRoute
          ? `${isHomeProjectRoute ? '/home-project' : '/late-night'}/orders/${created.order_number}/success?restaurant=${encodeURIComponent(paymentRestaurantSlug ?? currentSlug ?? '')}`
          : `/r/${currentSlug}/orders/${created.order_number}/success${tableToken ? `?table=${tableToken}` : ''}`);
      }
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : t('orderCreationFailed'));
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="page-shell flex min-h-[70vh] items-center justify-center"><Spinner /></div>;
  }

  if (order && order.order_type !== 'dine_in' && ! payment && !error) {
    return <div className="page-shell py-10"><Spinner /></div>;
  }

  const locale = restaurant?.default_locale ?? 'en';

  const currentOrderType = order?.order_type ?? effectiveOrderType;
  const isDineIn = currentOrderType === 'dine_in';
  const isDelivery = currentOrderType === 'delivery';
  const isTakeaway = currentOrderType === 'takeaway';
  const supportsManualPayment = isDineIn || isTakeaway || isDelivery;
  const selectedDeliveryZone = deliveryZones.find((zone) => zone.id === deliveryZoneId);
  const deliveryMinimumAmount = Number(selectedDeliveryZone?.minimum_order_amount ?? 0);
  const deliveryMinimumMet = !isDelivery
    || (Boolean(selectedDeliveryZone) && subtotal >= deliveryMinimumAmount);
  const showContactFields = isNewOrder && isDelivery && deliveryPaymentChoice === 'cash';
  const showTransferDetails = supportsManualPayment && (!isDelivery || deliveryPaymentChoice === 'now');
  const phoneIsInvalid = hasInvalidPhone;

  return (
    <div className="page-shell grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card className="glass-panel p-6 sm:p-7">
        {error ? (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-red-400/60 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200"
          >
            {error}
          </div>
        ) : null}
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-brand-600">
          <CreditCard size={12} /> {isDineIn ? t('payment') : t('completePayment')}
        </div>
        <h1 className="mt-5 text-3xl font-semibold text-ink-950">
          {isDineIn ? t('confirmTableOrder') : t('completePayment')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-600">
          {isDineIn ? t('transferPayment') : isDelivery ? t('deliveryDesc') : isTakeaway ? t('orderTypePickup') : t('mockDescription')}
        </p>

        {isTakeaway && isNewOrder ? (
          <label className="mt-4 block space-y-2 rounded-[1.5rem] border border-ink-100 bg-ink-50 p-5">
            <span className="text-sm font-semibold text-ink-800">{t('pickupTime')} *</span>
            <input
              type="datetime-local"
              value={pickupAt}
              onChange={(event) => setPickupAt(event.target.value)}
              className="w-full rounded-2xl border border-ink-200 bg-ink-50 px-4 py-3 text-sm text-ink-950 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </label>
        ) : null}

        {isDelivery && isNewOrder ? (
          <div className="mt-4 space-y-4 rounded-[1.5rem] border border-ink-200/70 bg-ink-50/60 p-5 shadow-inner">
            <label className="block space-y-2">
              <span className="text-sm font-semibold text-ink-800">{t('deliveryZone')} *</span>
              <DeliveryZoneSelect zones={deliveryZones} value={deliveryZoneId} onChange={setDeliveryZoneId} />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-semibold text-ink-800">{t('deliveryAddress')} *</span>
              <input value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} placeholder={t('deliveryAddressPlaceholder')} className="w-full rounded-2xl border border-ink-200 bg-ink-50 px-4 py-3 text-sm text-ink-950 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20" />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-semibold text-ink-800">{t('deliveryLandmark')}</span>
              <input value={deliveryLandmark} onChange={(event) => setDeliveryLandmark(event.target.value)} className="w-full rounded-2xl border border-ink-200 bg-ink-50 px-4 py-3 text-sm text-ink-950 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20" />
            </label>
            <label className="block space-y-2">
              <span className="text-sm font-semibold text-ink-800">{t('deliveryNotes')}</span>
              <textarea value={deliveryNotes} onChange={(event) => setDeliveryNotes(event.target.value)} placeholder={t('deliveryNotesPlaceholder')} rows={2} className="w-full rounded-2xl border border-ink-200 bg-ink-50 px-4 py-3 text-sm text-ink-950 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20" />
            </label>
            {deliveryZoneId ? (
              <p className="text-sm font-semibold text-brand-500">
                {t('deliveryFee')}: {formatMoney(deliveryZones.find((zone) => zone.id === deliveryZoneId)?.fee ?? 0, locale)}
              </p>
            ) : null}
            {selectedDeliveryZone && !deliveryMinimumMet ? (
              <p className="text-sm font-semibold text-rose-500">
                {t('minimumOrder')}: {formatMoney(deliveryMinimumAmount, locale)}
              </p>
            ) : null}
          </div>
        ) : null}

        {isDelivery && isNewOrder ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => setDeliveryPaymentChoice('now')} className={`rounded-2xl border p-4 text-start transition ${deliveryPaymentChoice === 'now' ? 'border-brand-500 bg-brand/15 shadow-[0_8px_24px_rgba(255,148,8,0.16)]' : 'border-ink-200/70 bg-ink-50/60 hover:border-brand-500/50'}`}>
              <strong className="block text-ink-950">الدفع الآن</strong>
              <span className="text-sm text-ink-600">أرسل إشعار الدفع لإتمام الطلب.</span>
            </button>
            <button type="button" onClick={() => setDeliveryPaymentChoice('cash')} className={`rounded-2xl border p-4 text-start transition ${deliveryPaymentChoice === 'cash' ? 'border-brand-500 bg-brand/15 shadow-[0_8px_24px_rgba(255,148,8,0.16)]' : 'border-ink-200/70 bg-ink-50/60 hover:border-brand-500/50'}`}>
              <strong className="block text-ink-950">الدفع عند الاستلام</strong>
              <span className="text-sm text-ink-600">ادفع لمندوب التوصيل عند وصول الطلب.</span>
            </button>
          </div>
        ) : null}

        {showContactFields ? (
          <div className="mt-4 grid gap-4 rounded-[1.5rem] border border-ink-200/70 bg-ink-50/60 p-5 sm:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-semibold text-ink-800">{t('yourName')} *</span>
              <input value={accountName} onChange={(event) => setAccountName(event.target.value)} placeholder={t('enterNamePlaceholder')} className="w-full rounded-2xl border border-ink-200 bg-ink-50 px-4 py-3 text-sm text-ink-950 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20" />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-semibold text-ink-800">{t('phoneNumber')} *</span>
              <input value={paymentPhone} onChange={(event) => setPaymentPhone(event.target.value)} placeholder={t('phonePlaceholder')} inputMode="tel" aria-invalid={phoneIsInvalid} className={`w-full rounded-2xl border ${phoneIsInvalid ? 'border-red-400' : 'border-ink-200'} bg-ink-50 px-4 py-3 text-sm text-ink-950 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20`} />
              {phoneIsInvalid ? <span className="text-xs font-semibold text-red-400">{t('invalidPhone')}</span> : null}
            </label>
          </div>
        ) : null}

        {showTransferDetails ? (
          <div className="mt-6 space-y-5 rounded-[1.5rem] border border-brand-500/60 bg-brand/10 p-5 shadow-lg shadow-brand-500/10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-800">{t('restaurantPaymentNumber')}</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {(paymentMethods.length > 0 ? paymentMethods : [{
                  key: 'legacy', label: t('restaurantPaymentNumber'), number: restaurant?.payment_phone ?? restaurant?.settings?.payment_phone ?? restaurant?.phone ?? '—',
                }]).map((method) => (
                  <div key={method.key} className="rounded-xl border border-brand-500/50 bg-ink-50/70 px-3 py-3">
                    <span className="block text-xs font-semibold text-ink-600">{method.label}</span>
                    <span className="mt-1 block text-lg font-bold tracking-wide text-ink-950">{method.number}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-2">
                <span className="text-sm font-semibold text-ink-800">{t('paymentAccountName')} *</span>
                <input value={accountName} onChange={(event) => setAccountName(event.target.value)} className="w-full rounded-2xl border border-ink-200 bg-ink-100 px-4 py-3 text-sm text-ink-950 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20" />
              </label>
              <label className="space-y-2">
                <span className="text-sm font-semibold text-ink-800">{t('paymentPhone')} *</span>
                <input value={paymentPhone} onChange={(event) => setPaymentPhone(event.target.value)} inputMode="tel" aria-invalid={phoneIsInvalid} className={`w-full rounded-2xl border ${phoneIsInvalid ? 'border-red-400' : 'border-ink-200'} bg-ink-100 px-4 py-3 text-sm text-ink-950 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20`} />
                {phoneIsInvalid ? <span className="text-xs font-semibold text-red-400">{t('invalidPaymentPhone')}</span> : null}
              </label>
            </div>
            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-brand-400 bg-ink-100 px-4 py-4 text-sm font-semibold text-ink-800 transition hover:border-brand-600 hover:bg-ink-200">
              <Upload size={18} />
              {receipt ? receipt.name : t('chooseReceipt')}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(event) => setReceipt(event.target.files?.[0] ?? null)} />
            </label>
          </div>
        ) : null}

        {!isNewOrder ? <div className="mt-6 rounded-[1.75rem] bg-ink-100 px-6 py-5 text-ink-950">
          <p className="text-xs uppercase tracking-[0.24em] text-ink-400">{t('order')}</p>
          <p className="mt-2 text-xl font-semibold">#{order?.order_number ?? t('cart')}</p>
          <p className="mt-1 text-sm text-ink-500">{order ? `${t('total')} ${formatMoney(order.total, locale)}` : t('continue')}</p>
        </div> : null}

        {!isNewOrder ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-ink-50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-ink-500">{t('paymentStatus')}</p>
            <p className="mt-1 text-lg font-semibold text-ink-950">{payment ? paymentStatusLabel(t, payment.status) : t('paymentStatusPending')}</p>
            </div>
            <div className="rounded-2xl bg-ink-50 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-ink-500">{t('provider')}</p>
            <p className="mt-1 text-lg font-semibold text-ink-950">{payment?.provider ?? 'manual_transfer'}</p>
            </div>
          </div>
        ) : null}

        {isDelivery && isNewOrder && deliveryPaymentChoice === 'cash' ? (
          <Button fullWidth className="mt-6 gap-2" onClick={() => void submitCashOnDelivery()} disabled={processing || !deliveryMinimumMet}>
            {processing ? <LoaderCircle size={16} className="animate-spin" /> : null}
            تأكيد الطلب والدفع عند الاستلام
          </Button>
        ) : supportsManualPayment ? (
          <Button fullWidth className="mt-6 gap-2" onClick={() => void submitManual()} disabled={processing || !deliveryMinimumMet}>
            {processing ? <LoaderCircle size={16} className="animate-spin" /> : null}
            {t('submitOrderAndPayment')}
          </Button>
        ) : (
        <Button fullWidth className="mt-6 gap-2" onClick={handleConfirm} disabled={processing || payment?.status === 'paid'}>
          {processing ? <LoaderCircle size={16} className="animate-spin" /> : null}
          {payment?.status === 'paid' ? t('paymentCompleted') : t('payNow')}
        </Button>
        )}
      </Card>

      {!isNewOrder ? <Card className="h-fit p-5">
        <p className="text-xs uppercase tracking-[0.24em] text-ink-500">{t('orderDetails')}</p>
        <div className="mt-4 space-y-3 text-sm text-ink-700">
          {order?.items?.map((item) => (
            <div key={`${item.product_id}-${item.product_name_snapshot}`} className="flex justify-between gap-3">
              <span>{item.product_name_snapshot} × {item.quantity}</span>
              <span className="font-semibold text-ink-950">{formatMoney(item.line_total, locale)}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-ink-100 pt-3 text-base">
            <span>{t('total')}</span>
            <span className="font-bold">{order ? formatMoney(order.total, locale) : '—'}</span>
          </div>
        </div>
        <Link to={isLateNightRoute
          ? `${isHomeProjectRoute ? '/home-project' : '/late-night'}/orders/${orderNumber}/status?restaurant=${encodeURIComponent(currentSlug ?? '')}`
          : `/r/${currentSlug}/orders/${orderNumber}/status${tableToken ? `?table=${tableToken}` : ''}`}>
          <Button variant="secondary" fullWidth className="mt-5">{t('viewOrderStatus')}</Button>
        </Link>
      </Card> : null}
    </div>
  );
}
