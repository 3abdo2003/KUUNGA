import {useMemo, useState, type FormEvent} from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Download,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  Ticket,
  Trash2,
} from 'lucide-react';
import type {CartSelection, ConcertEvent, MockDigitalTicket, MockPromoCode} from '../../types';
import {fmtMoney} from '../../data/mockData';
import {EventPoster} from '../EventPoster';
import {OrdersAPI, PromotionsAPI, getApiError} from '../../services/api';

interface CheckoutViewProps {
  event: ConcertEvent;
  cart: CartSelection;
  promos: MockPromoCode[];
  onUpdateCart: (next: CartSelection) => void;
  onOrderCompleted?: (tickets: MockDigitalTicket[], orderRef: string) => void;
  onBackToEvent: () => void;
  onViewTickets: () => void;
}

type CheckoutViewState = 'form' | 'success' | 'failure';

export function CheckoutView({
  event,
  cart,
  onUpdateCart,
  onOrderCompleted,
  onBackToEvent,
  onViewTickets,
}: CheckoutViewProps) {
  const [viewState, setViewState] = useState<CheckoutViewState>('form');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple' | 'bank'>('card');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<MockPromoCode | null>(null);
  const [serverDiscount, setServerDiscount] = useState(0);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrderRef, setConfirmedOrderRef] = useState('');
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [confirmedTicketCount, setConfirmedTicketCount] = useState(0);
  const [failureReason, setFailureReason] = useState('');

  const summary = useMemo(() => {
    const subtotal = cart.items.reduce((s, i) => s + i.price * i.quantity, 0);
    const discount = Math.min(serverDiscount, subtotal);
    const total = Math.max(0, subtotal - discount);
    const count = cart.items.reduce((s, i) => s + i.quantity, 0);
    return {subtotal, discount, total, count};
  }, [cart.items, serverDiscount]);

  const adjustItem = (tierId: string, delta: number) => {
    const nextItems = cart.items
      .map((item) =>
        item.tierId === tierId
          ? {...item, quantity: Math.max(0, Math.min(6, item.quantity + delta))}
          : item,
      )
      .filter((i) => i.quantity > 0);
    onUpdateCart({...cart, items: nextItems});
    if (appliedPromo) {
      setAppliedPromo(null);
      setServerDiscount(0);
    }
  };

  const applyPromo = async (e: FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setPromoError(null);
    try {
      const data = await PromotionsAPI.validate({
        code,
        eventId: event.id,
        subtotal: summary.subtotal,
        email: email.trim() || undefined,
      });
      if (data.promotion) {
        setAppliedPromo(data.promotion);
        setServerDiscount(data.discount || 0);
      } else {
        setAppliedPromo(null);
        setServerDiscount(0);
        setPromoError('Invalid or expired promo code.');
      }
    } catch (err) {
      setAppliedPromo(null);
      setServerDiscount(0);
      setPromoError(getApiError(err, 'Invalid or expired promo code.'));
    }
  };

  const handleCheckout = async (outcome: 'succeeded' | 'failed' = 'succeeded') => {
    setCheckoutError(null);
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      setCheckoutError('Please complete your full name, phone number, and email address.');
      return;
    }
    if (summary.count === 0) {
      setCheckoutError('Your cart is empty.');
      return;
    }

    setSubmitting(true);
    try {
      // 1. Create pending order + atomic inventory reservation + payment intent on backend
      const created = await OrdersAPI.checkout({
        eventId: event.id,
        customerName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        paymentMethod,
        promoCode: appliedPromo?.code || '',
        items: cart.items.map((i) => ({
          ticketTypeId: i.tierId,
          quantity: i.quantity,
        })),
      });

      const orderRef = created.order.id;
      const transactionReference = created.payment?.transactionReference;

      // 2. Confirm via HMAC-signed backend webhook (sandbox adapter)
      const confirmed = await OrdersAPI.confirmSandboxPayment({
        orderRef,
        transactionReference,
        outcome,
        failureReason: outcome === 'failed' ? 'Card authorization declined by issuer.' : '',
      });

      if (outcome === 'succeeded') {
        setConfirmedOrderRef(orderRef);
        setConfirmedTotal(confirmed.order.total);
        setConfirmedTicketCount(confirmed.tickets?.length || summary.count);
        onOrderCompleted?.(confirmed.tickets || [], orderRef);
        onUpdateCart({eventId: event.id, items: []});
        setAppliedPromo(null);
        setServerDiscount(0);
        setPromoInput('');
        setViewState('success');
      } else {
        setFailureReason('Card authorization declined by issuer (reserved inventory released).');
        setViewState('failure');
      }
    } catch (err) {
      setCheckoutError(getApiError(err, 'Unable to complete checkout. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-8 pb-20 animate-fade-in">
      {/* Top Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToEvent}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1C1A]/65 hover:text-[#1C1C1A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {event.displayWord}</span>
        </button>
        <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#1C1C1A]/[0.09] bg-[#F0EEDF]/70 px-3 py-1.5 text-xs font-medium text-[#1C1C1A]/70">
          <Lock className="h-3.5 w-3.5 text-[#16326F]" />
          <span>Verified Sandbox Payment Adapter</span>
        </div>
      </div>

      {/* PAYMENT SUCCESS STATE */}
      {viewState === 'success' && (
        <div className="mx-auto max-w-2xl rounded-[24px] border border-[#1C1C1A]/[0.08] bg-white p-8 sm:p-12 shadow-card text-center animate-fade-in">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#15803D]/10 text-[#15803D]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-[30px] font-bold tracking-[-0.025em] text-[#1C1C1A]">
            Order confirmed
          </h1>
          <p className="mt-2 text-sm text-[#1C1C1A]/65 max-w-md mx-auto">
            Your digital passes for <strong>{event.title}</strong> are ready and linked to{' '}
            <span className="font-mono font-medium text-[#1C1C1A]">{phone}</span> and{' '}
            <span className="font-medium text-[#1C1C1A]">{email}</span>.
          </p>

          <div className="mt-8 rounded-2xl border border-[#1C1C1A]/[0.08] bg-[#FAFAF7] p-5 text-left space-y-3 text-sm tabular-nums">
            <div className="flex items-center justify-between border-b border-[#1C1C1A]/[0.08] pb-3">
              <span className="text-[#1C1C1A]/60">Order reference</span>
              <span className="font-mono font-semibold text-[#1C1C1A]">#{confirmedOrderRef}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#1C1C1A]/60">Event date</span>
              <span className="font-medium text-[#1C1C1A]">{event.date} · {event.time} {event.timezone}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#1C1C1A]/60">Venue</span>
              <span className="font-medium text-[#1C1C1A]">{event.venue}, {event.city}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#1C1C1A]/60">Tickets issued</span>
              <span className="font-medium text-[#1C1C1A]">
                {confirmedTicketCount} single-use QR pass{confirmedTicketCount === 1 ? '' : 'es'}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[#1C1C1A]/[0.08] pt-3 font-bold text-[#1C1C1A]">
              <span>Amount paid</span>
              <span>{fmtMoney(confirmedTotal)}</span>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={onViewTickets}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#16326F] px-6 text-sm font-semibold text-[#F0EEDF] hover:bg-[#1C1C1A] transition-colors cursor-pointer"
            >
              <Ticket className="h-4 w-4" />
              <span>View My Tickets</span>
            </button>
            <button
              type="button"
              onClick={onViewTickets}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#1C1C1A]/15 bg-white px-6 text-sm font-semibold text-[#1C1C1A] hover:bg-[#FAFAF7] transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Access Passes</span>
            </button>
          </div>
        </div>
      )}

      {/* PAYMENT FAILURE STATE */}
      {viewState === 'failure' && (
        <div className="mx-auto max-w-xl rounded-[24px] border border-[#1C1C1A]/[0.08] bg-white p-8 sm:p-12 shadow-card text-center animate-fade-in">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#B91C1C]/10 text-[#B91C1C]">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h1 className="mt-6 text-[28px] font-bold tracking-[-0.025em] text-[#1C1C1A]">
            Payment could not be confirmed
          </h1>
          <p className="mt-2.5 text-sm text-[#1C1C1A]/70 leading-relaxed">
            No charge has been completed and any reserved inventory has been released safely so you can retry without starting over.
          </p>

          <div className="mt-6 rounded-xl border border-[#B91C1C]/20 bg-[#B91C1C]/[0.04] px-4 py-3 text-xs font-medium text-[#B91C1C]">
            Reason: {failureReason || 'card_declined'}
          </div>

          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setViewState('form')}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#FE4A2A] px-6 text-sm font-semibold text-[#F0EEDF] hover:bg-[#1C1C1A] transition-colors cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Retry payment</span>
            </button>
            <button
              type="button"
              onClick={onBackToEvent}
              className="inline-flex h-12 items-center justify-center rounded-xl border border-[#1C1C1A]/15 bg-white px-6 text-sm font-semibold text-[#1C1C1A] hover:bg-[#FAFAF7] transition-colors cursor-pointer"
            >
              Return to event
            </button>
          </div>
        </div>
      )}

      {/* CHECKOUT & CART FORM */}
      {viewState === 'form' && (
        <div>
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h1 className="text-[32px] font-bold tracking-[-0.03em] text-[#1C1C1A]">
                Cart & Checkout
              </h1>
              <p className="mt-1 text-sm text-[#1C1C1A]/60">
                Enter your phone number and email to link your single-use QR passes.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#1C1C1A]/60">
              <Lock className="h-3.5 w-3.5 text-[#16326F]" />
              <span>Encrypted checkout</span>
            </div>
          </div>

          {/* Mobile Collapsible Order Summary */}
          <div className="mb-6 lg:hidden rounded-2xl border border-[#1C1C1A]/[0.09] bg-white shadow-card overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileSummaryOpen((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-4 text-sm font-semibold text-[#1C1C1A]"
            >
              <span className="inline-flex items-center gap-2">
                <span>Order summary ({summary.count})</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${mobileSummaryOpen ? 'rotate-180' : ''}`}
                />
              </span>
              <span className="font-mono tabular-nums">{fmtMoney(summary.total)}</span>
            </button>
            {mobileSummaryOpen && (
              <div className="border-t border-[#1C1C1A]/[0.08] px-5 py-4 space-y-2 text-sm tabular-nums">
                {cart.items.map((item) => (
                  <div key={item.tierId} className="flex justify-between text-[#1C1C1A]/75">
                    <span>{item.quantity} × {item.name}</span>
                    <span>{fmtMoney(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-8 items-start">
            {/* Left Form Column */}
            <div className="space-y-6">
              {/* Step 1: Attendee Details */}
              <div className="rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-6 sm:p-7 shadow-card space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[#1C1C1A]">
                    1. Customer details
                  </h2>
                  <span className="text-xs text-[#1C1C1A]/50">Phone & email required</span>
                </div>

                <div className="space-y-4">
                  <div>
                    <label htmlFor="ck-name" className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                      Full name <span className="text-[#FE4A2A]">*</span>
                    </label>
                    <input
                      id="ck-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Mariam Hassan"
                      className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm text-[#1C1C1A] focus:border-[#16326F] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="ck-phone" className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                        Phone number <span className="text-[#FE4A2A]">*</span>
                      </label>
                      <input
                        id="ck-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+20 100 412 8891"
                        className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm text-[#1C1C1A] tabular-nums focus:border-[#16326F] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="ck-email" className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                        Email address <span className="text-[#FE4A2A]">*</span>
                      </label>
                      <input
                        id="ck-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@email.com"
                        className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm text-[#1C1C1A] focus:border-[#16326F] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2: Payment Method */}
              <div className="rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-6 sm:p-7 shadow-card space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[#1C1C1A]">
                    2. Payment method
                  </h2>
                  <span className="text-xs text-[#15803D] font-semibold">Sandbox adapter</span>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      {id: 'card', label: 'Card'},
                      {id: 'apple', label: 'Apple Pay'},
                      {id: 'bank', label: 'InstaPay / Bank'},
                    ] as {id: 'card' | 'apple' | 'bank'; label: string}[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`h-11 rounded-[10px] border text-xs font-semibold transition-all cursor-pointer ${
                        paymentMethod === m.id
                          ? 'border-[#16326F] bg-[#16326F]/[0.06] text-[#16326F]'
                          : 'border-[#1C1C1A]/12 bg-[#FAFAF7] text-[#1C1C1A]/70 hover:text-[#1C1C1A]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {paymentMethod === 'card' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                        Card number
                      </label>
                      <div className="relative">
                        <CreditCard className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1C1C1A]/40" />
                        <input
                          type="text"
                          defaultValue="4242  ••••  ••••  4242"
                          className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] pl-10 pr-4 font-mono text-sm text-[#1C1C1A] focus:border-[#16326F] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {checkoutError && (
                  <div className="rounded-xl border border-[#B91C1C]/20 bg-[#B91C1C]/[0.05] px-4 py-3 text-xs font-medium text-[#B91C1C]">
                    {checkoutError}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    disabled={submitting || summary.count === 0}
                    onClick={() => handleCheckout('succeeded')}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#FE4A2A] px-6 text-sm font-semibold text-[#F0EEDF] transition-all hover:bg-[#1C1C1A] active:scale-[0.98] disabled:opacity-40 cursor-pointer"
                  >
                    <Lock className="h-4 w-4" />
                    <span>{submitting ? 'Processing...' : `Pay ${fmtMoney(summary.total)}`}</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting || summary.count === 0}
                    onClick={() => handleCheckout('failed')}
                    className="inline-flex h-12 items-center justify-center rounded-xl border border-[#1C1C1A]/15 bg-[#FAFAF7] px-4 text-xs font-semibold text-[#1C1C1A]/75 hover:bg-[#B91C1C]/10 hover:text-[#B91C1C] disabled:opacity-40 cursor-pointer"
                  >
                    Simulate decline
                  </button>
                </div>
              </div>
            </div>

            {/* Right Sticky Cart Summary */}
            <aside className="lg:sticky lg:top-24 rounded-2xl border border-[#1C1C1A]/[0.1] bg-white p-6 shadow-card space-y-5">
              <div className="flex items-center gap-3.5 border-b border-[#1C1C1A]/[0.08] pb-4">
                <EventPoster
                  displayWord={event.displayWord}
                  artistCode={event.artistCode}
                  theme={event.theme}
                  coverImageUrl={event.coverImageUrl}
                  variant="thumb"
                  className="h-16 w-16 rounded-xl shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#16326F]">
                    {event.artist}
                  </div>
                  <h3 className="text-sm font-bold text-[#1C1C1A] truncate">
                    {event.title}
                  </h3>
                  <div className="text-xs text-[#1C1C1A]/60 truncate">
                    {event.date} · {event.venue}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {cart.items.length === 0 ? (
                  <div className="rounded-xl bg-[#FAFAF7] p-6 text-center text-xs text-[#1C1C1A]/60">
                    Your cart is empty.{' '}
                    <button
                      type="button"
                      onClick={onBackToEvent}
                      className="font-semibold text-[#16326F] underline cursor-pointer"
                    >
                      Add tickets
                    </button>
                  </div>
                ) : (
                  cart.items.map((item) => (
                    <div
                      key={item.tierId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#1C1C1A]/[0.07] bg-[#FAFAF7] p-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#1C1C1A] truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-[#1C1C1A]/55 tabular-nums">
                          {fmtMoney(item.price)} each
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustItem(item.tierId, -1)}
                          aria-label={`Decrease ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#1C1C1A]/12 bg-white text-[#1C1C1A] hover:bg-[#1C1C1A]/5 cursor-pointer"
                        >
                          {item.quantity === 1 ? (
                            <Trash2 className="h-3 w-3 text-[#B91C1C]" />
                          ) : (
                            <Minus className="h-3 w-3" />
                          )}
                        </button>
                        <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustItem(item.tierId, 1)}
                          aria-label={`Increase ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#1C1C1A]/12 bg-white text-[#1C1C1A] hover:bg-[#1C1C1A]/5 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Promo Code validated against backend */}
              <div className="space-y-1.5">
                <form onSubmit={applyPromo} className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value);
                      setPromoError(null);
                    }}
                    placeholder="Promo code (try KUUNGA10)"
                    className="h-10 flex-1 rounded-[10px] border border-[#1C1C1A]/12 bg-[#FAFAF7] px-3 text-xs uppercase text-[#1C1C1A] placeholder:normal-case placeholder:text-[#1C1C1A]/40 focus:border-[#16326F] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-10 rounded-[10px] border border-[#1C1C1A]/15 bg-white px-3.5 text-xs font-semibold text-[#1C1C1A] hover:bg-[#1C1C1A] hover:text-[#F0EEDF] transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </form>
                {promoError && <p className="text-[11px] text-[#B91C1C]">{promoError}</p>}
                {appliedPromo && (
                  <p className="flex items-center justify-between text-[11px] text-[#15803D] font-medium">
                    <span>Applied: {appliedPromo.code} ({appliedPromo.discountLabel})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedPromo(null);
                        setServerDiscount(0);
                        setPromoInput('');
                      }}
                      className="underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </p>
                )}
              </div>

              <div className="space-y-2 border-t border-[#1C1C1A]/[0.08] pt-4 text-sm tabular-nums">
                <div className="flex justify-between text-[#1C1C1A]/70">
                  <span>Tickets subtotal</span>
                  <span>{fmtMoney(summary.subtotal)}</span>
                </div>
                {summary.discount > 0 && appliedPromo && (
                  <div className="flex justify-between text-[#15803D] font-medium">
                    <span>Promo ({appliedPromo.code})</span>
                    <span>− {fmtMoney(summary.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#1C1C1A]/[0.08] pt-3 text-base font-bold text-[#1C1C1A]">
                  <span>Total due</span>
                  <span>{fmtMoney(summary.total)}</span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}
    </section>
  );
}
