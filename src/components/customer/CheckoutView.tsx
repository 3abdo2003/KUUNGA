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
import type {CartSelection, ConcertEvent, MockPromoCode} from '../../types';
import {fmtMoney} from '../../data/mockData';
import {EventPoster} from '../EventPoster';

interface CheckoutViewProps {
  event: ConcertEvent;
  cart: CartSelection;
  promos: MockPromoCode[];
  onUpdateCart: (next: CartSelection) => void;
  onBackToEvent: () => void;
  onViewTickets: () => void;
}

type CheckoutPreviewState = 'form' | 'success' | 'failure';

export function CheckoutView({
  event,
  cart,
  promos,
  onUpdateCart,
  onBackToEvent,
  onViewTickets,
}: CheckoutViewProps) {
  const [viewState, setViewState] = useState<CheckoutPreviewState>('form');
  const [fullName, setFullName] = useState('Mariam Hassan');
  const [email, setEmail] = useState('mariam.hassan@email.com');
  const [phone, setPhone] = useState('+20 100 412 8891');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'apple' | 'bank'>('card');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<MockPromoCode | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const summary = useMemo(() => {
    const subtotal = cart.items.reduce((s, i) => s + i.price * i.quantity, 0);
    let discount = 0;
    if (appliedPromo) {
      discount =
        appliedPromo.discountType === 'percent'
          ? Math.round((subtotal * appliedPromo.discountValue) / 100)
          : appliedPromo.discountValue;
    }
    discount = Math.min(discount, subtotal);
    const total = Math.max(0, subtotal - discount);
    const count = cart.items.reduce((s, i) => s + i.quantity, 0);
    return {subtotal, discount, total, count};
  }, [cart.items, appliedPromo]);

  const adjustItem = (tierId: string, delta: number) => {
    const nextItems = cart.items
      .map((item) =>
        item.tierId === tierId
          ? {...item, quantity: Math.max(0, Math.min(6, item.quantity + delta))}
          : item,
      )
      .filter((i) => i.quantity > 0);
    onUpdateCart({...cart, items: nextItems});
  };

  const applyPromo = (e: FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const match = promos.find((p) => p.code.toUpperCase() === code && p.status === 'Active');
    if (match) {
      setAppliedPromo(match);
      setPromoError(null);
    } else {
      setAppliedPromo(null);
      setPromoError('Invalid or expired promo code.');
    }
  };

  return (
    <section className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-8 pb-20 animate-fade-in">
      {/* Top Bar + Screen State Preview Switcher */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToEvent}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1C1A]/65 hover:text-[#1C1C1A] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {event.displayWord}</span>
        </button>

        <div className="flex items-center gap-1 rounded-xl border border-[#1C1C1A]/[0.09] bg-[#F0EEDF]/70 p-1">
          {(
            [
              {id: 'form', label: 'Cart & Checkout'},
              {id: 'success', label: 'Success State'},
              {id: 'failure', label: 'Failure State'},
            ] as {id: CheckoutPreviewState; label: string}[]
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setViewState(s.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                viewState === s.id
                  ? 'bg-white text-[#1C1C1A] shadow-sm'
                  : 'text-[#1C1C1A]/65 hover:text-[#1C1C1A]'
              }`}
            >
              {s.label}
            </button>
          ))}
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
              <span className="font-mono font-semibold text-[#1C1C1A]">#ORD-849210</span>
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
              <span className="font-medium text-[#1C1C1A]">{summary.count} single-use QR pass{summary.count === 1 ? '' : 'es'}</span>
            </div>
            <div className="flex items-center justify-between border-t border-[#1C1C1A]/[0.08] pt-3 font-bold text-[#1C1C1A]">
              <span>Amount paid</span>
              <span>{fmtMoney(summary.total)}</span>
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
              <span>Download Passes</span>
            </button>
          </div>

          <p className="mt-6 text-xs text-[#1C1C1A]/50">
            Access your QR codes and ticket codes anytime in My Tickets using your phone number or code.
          </p>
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
            Your card issuer declined the authorization request. No charge has been completed and your selected tickets remain held safely in your cart so you can retry without starting over.
          </p>

          <div className="mt-6 rounded-xl border border-[#B91C1C]/20 bg-[#B91C1C]/[0.04] px-4 py-3 text-xs font-medium text-[#B91C1C]">
            Reason: Insufficient funds or bank security check required (Code: card_declined)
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
          <p className="mt-5 text-xs text-[#1C1C1A]/50">
            Need help? Contact support@kuunga.live and quote reference #ATT-449012.
          </p>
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
              {/* Step 1: Attendee Details (Phone & Email mandatory) */}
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
                        className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm text-[#1C1C1A] tabular-nums focus:border-[#16326F] focus:bg-white focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-[#1C1C1A]/50">
                        Primary ID used to look up your tickets later.
                      </p>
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
                        className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm text-[#1C1C1A] focus:border-[#16326F] focus:bg-white focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-[#1C1C1A]/50">
                        Where we send your QR pass & receipt.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2: Payment Method Mockup */}
              <div className="rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-6 sm:p-7 shadow-card space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[#1C1C1A]">
                    2. Payment method
                  </h2>
                  <span className="text-xs text-[#1C1C1A]/50">UI mockup only</span>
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
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                          Expiry
                        </label>
                        <input
                          type="text"
                          defaultValue="09 / 29"
                          className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 font-mono text-sm text-[#1C1C1A] focus:border-[#16326F] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                          Security code
                        </label>
                        <input
                          type="text"
                          defaultValue="482"
                          className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 font-mono text-sm text-[#1C1C1A] focus:border-[#16326F] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'apple' && (
                  <div className="rounded-xl border border-[#1C1C1A]/10 bg-[#1C1C1A] px-5 py-4 text-center text-sm font-semibold text-[#F0EEDF]">
                    Express Apple Pay sheet preview
                  </div>
                )}

                {paymentMethod === 'bank' && (
                  <div className="rounded-xl border border-[#1C1C1A]/10 bg-[#FAFAF7] px-4 py-3 text-xs text-[#1C1C1A]/75 leading-relaxed">
                    Instant InstaPay / bank redirect flow. Tickets are issued automatically once settlement clears.
                  </div>
                )}

                <button
                  type="button"
                  disabled={summary.count === 0 || !phone.trim() || !email.trim()}
                  onClick={() => setViewState('success')}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FE4A2A] px-6 text-sm font-semibold text-[#F0EEDF] transition-all hover:bg-[#1C1C1A] active:scale-[0.98] disabled:opacity-40 cursor-pointer"
                >
                  <Lock className="h-4 w-4" />
                  <span>Pay {fmtMoney(summary.total)}</span>
                </button>
              </div>
            </div>

            {/* Right Sticky Cart Summary (NO SERVICE FEES) */}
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

              {/* Cart Line Items with inline quantity steppers */}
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

              {/* Promo Code */}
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
                        setPromoInput('');
                      }}
                      className="underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </p>
                )}
              </div>

              {/* Price Breakdown (NO FEES) */}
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
