import {useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Info,
  MapPin,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Users,
} from 'lucide-react';
import type {CartSelection, ConcertEvent} from '../../types';
import {fmtMoney} from '../../data/mockData';
import {EventPoster} from '../EventPoster';

interface EventDetailViewProps {
  event: ConcertEvent;
  onBack: () => void;
  onAddToCart: (selection: CartSelection) => void;
  onProceedToCheckout: (selection: CartSelection) => void;
}

export function EventDetailView({
  event,
  onBack,
  onAddToCart,
  onProceedToCheckout,
}: EventDetailViewProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const firstActive = event.tiers.find((t) => t.status === 'Active' || t.status === 'Low Stock');
    return firstActive ? {[firstActive.id]: 1} : {};
  });
  const [shared, setShared] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const selectedItems = useMemo(() => {
    return event.tiers
      .map((tier) => ({
        tierId: tier.id,
        name: tier.name,
        price: tier.price,
        quantity: quantities[tier.id] || 0,
      }))
      .filter((i) => i.quantity > 0);
  }, [event.tiers, quantities]);

  const totals = useMemo(() => {
    const total = selectedItems.reduce((s, i) => s + i.price * i.quantity, 0);
    const count = selectedItems.reduce((s, i) => s + i.quantity, 0);
    return {total, count};
  }, [selectedItems]);

  const updateQty = (tierId: string, delta: number, max: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, Math.min(max, (prev[tierId] || 0) + delta));
      return {...prev, [tierId]: next};
    });
    setJustAdded(false);
  };

  const handleShare = () => {
    setShared(true);
    setTimeout(() => setShared(false), 1800);
  };

  const handleAdd = () => {
    if (totals.count === 0) return;
    onAddToCart({eventId: event.id, items: selectedItems});
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2200);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-6 pb-20 animate-fade-in">
      {/* Back breadcrumb */}
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1C1A]/65 hover:text-[#1C1C1A] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to events</span>
      </button>

      {/* Wide Cover Hero */}
      <div className="relative mb-10 overflow-hidden rounded-[24px] bg-[#161513] text-[#F0EEDF] shadow-card">
        <EventPoster
          displayWord={event.displayWord}
          artistCode={event.artistCode}
          theme={event.theme}
          coverImageUrl={event.coverImageUrl}
          variant="banner"
          className="absolute inset-0 h-full w-full"
        />

        <div className="relative z-10 flex flex-col justify-between gap-8 p-7 sm:p-10 lg:p-12 min-h-[300px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-medium text-[#F0EEDF]/80">
              {event.category} <span aria-hidden="true">·</span> {event.editionLabel}
            </div>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0EEDF]/25 bg-[#1C1C1A]/40 px-3.5 py-2 text-xs font-medium text-[#F0EEDF] backdrop-blur-sm hover:bg-[#F0EEDF]/15 transition-colors cursor-pointer"
            >
              {shared ? <Check className="h-3.5 w-3.5 text-[#B1BFE2]" /> : <Share2 className="h-3.5 w-3.5" />}
              <span>{shared ? 'Link copied' : 'Share'}</span>
            </button>
          </div>

          <div className="max-w-2xl space-y-3">
            <div className="text-sm font-medium text-[#B1BFE2]">{event.artist}</div>
            <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold tracking-[-0.03em] leading-[1.06] text-balance">
              {event.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#F0EEDF]/85 tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#FE4A2A]" />
                {event.date}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#FE4A2A]" />
                Doors {event.doorsTime} · Start {event.time} {event.timezone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#FE4A2A]" />
                {event.venue}, {event.city}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Decision Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-10 items-start">
        {/* Left: Event Details & Policies */}
        <div className="space-y-8">
          <section className="rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-6 sm:p-8 shadow-card space-y-4">
            <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#1C1C1A]">
              About this concert
            </h2>
            <p className="text-[15px] leading-[1.65] text-[#1C1C1A]/75">
              {event.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#1C1C1A]/[0.08] pt-5 text-sm">
              <div>
                <div className="text-xs font-semibold text-[#1C1C1A]/50">Lineup</div>
                <ul className="mt-2 space-y-1 text-[#1C1C1A]">
                  {event.lineup.map((act) => (
                    <li key={act} className="font-medium">
                      {act}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-semibold text-[#1C1C1A]/50">Schedule</div>
                  <div className="mt-1 text-[#1C1C1A] tabular-nums">
                    Doors {event.doorsTime} · Show {event.time} – {event.endTime} {event.timezone}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#1C1C1A]/50">Age requirement</div>
                  <div className="mt-1 text-[#1C1C1A]">{event.ageRestriction}</div>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-6 sm:p-8 shadow-card space-y-5">
            <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#1C1C1A]">
              Venue & entry guide
            </h2>
            <div className="space-y-4 text-sm text-[#1C1C1A]/75">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-[#16326F] shrink-0" />
                <div>
                  <div className="font-semibold text-[#1C1C1A]">{event.venue}</div>
                  <div>{event.address}</div>
                  {event.mapsUrl && (
                    <a
                      href={event.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#16326F] hover:text-[#FE4A2A] hover:underline transition-colors"
                    >
                      <span>Open in Google Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 text-[#16326F] shrink-0" />
                <div>
                  <div className="font-semibold text-[#1C1C1A]">Entry & QR requirements</div>
                  <div>{event.entryRequirements}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-4 w-4 text-[#16326F] shrink-0" />
                <div>
                  <div className="font-semibold text-[#1C1C1A]">Accessibility</div>
                  <div>{event.accessibilityNote}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-4 w-4 text-[#16326F] shrink-0" />
                <div>
                  <div className="font-semibold text-[#1C1C1A]">Refund & transfer policy</div>
                  <div>{event.refundPolicy}</div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Sticky Ticket Selection Card (NO SERVICE FEES) */}
        <aside className="lg:sticky lg:top-24 rounded-2xl border border-[#1C1C1A]/[0.1] bg-white p-6 shadow-card space-y-5">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#1C1C1A]">
                Select tickets
              </h2>
              <p className="mt-0.5 text-xs text-[#1C1C1A]/60">
                The price you see is the exact price you pay.
              </p>
            </div>
            <span className="text-xs font-medium text-[#1C1C1A]/55 tabular-nums">
              {Math.max(0, event.capacity - event.soldCount)} open
            </span>
          </div>

          <div className="space-y-3">
            {event.tiers.map((tier) => {
              const qty = quantities[tier.id] || 0;
              const avail = Math.max(0, tier.allocated - tier.sold - tier.reserved);
              const disabled = tier.status === 'Sold Out' || tier.status === 'Paused' || avail === 0;
              const selected = qty > 0;

              return (
                <div
                  key={tier.id}
                  className={`rounded-[14px] border p-4 transition-all ${
                    selected
                      ? 'border-[#16326F] bg-[#16326F]/[0.03]'
                      : disabled
                        ? 'border-[#1C1C1A]/[0.06] bg-[#FAFAF7] opacity-65'
                        : 'border-[#1C1C1A]/[0.1] bg-white hover:border-[#1C1C1A]/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[15px] font-semibold text-[#1C1C1A]">
                          {tier.name}
                        </span>
                        {tier.status === 'Low Stock' && (
                          <span className="text-[11px] font-semibold text-[#B45309]">
                            · Low stock
                          </span>
                        )}
                        {(tier.status === 'Sold Out' || avail === 0) && (
                          <span className="text-[11px] font-semibold text-[#B91C1C]">
                            · Sold out
                          </span>
                        )}
                        {tier.status === 'Paused' && (
                          <span className="text-[11px] font-semibold text-[#1C1C1A]/50">
                            · Paused
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#1C1C1A]/65 leading-relaxed">
                        {tier.description}
                      </p>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-[16px] font-bold text-[#1C1C1A]">
                        {fmtMoney(tier.price)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#1C1C1A]/[0.06] pt-3">
                    <span className="text-[11px] text-[#1C1C1A]/55 tabular-nums">
                      {disabled
                        ? tier.status === 'Paused'
                          ? 'Sales temporarily paused'
                          : 'Sold out'
                        : `Max ${tier.limitPerOrder} per order · ${avail} left`}
                    </span>

                    {!disabled && (
                      <div className="flex items-center gap-1 rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQty(tier.id, -1, Math.min(tier.limitPerOrder, avail))}
                          disabled={qty <= 0}
                          aria-label={`Remove one ${tier.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#1C1C1A] hover:bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(tier.id, 1, Math.min(tier.limitPerOrder, avail))}
                          disabled={qty >= Math.min(tier.limitPerOrder, avail)}
                          aria-label={`Add one ${tier.name}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#1C1C1A] hover:bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Running Summary — No service fees */}
          <div className="space-y-2 border-t border-[#1C1C1A]/[0.09] pt-4 text-sm tabular-nums">
            <div className="flex justify-between text-[#1C1C1A]/70">
              <span>Selected ({totals.count} {totals.count === 1 ? 'ticket' : 'tickets'})</span>
              <span>{fmtMoney(totals.total)}</span>
            </div>
            <div className="flex justify-between border-t border-[#1C1C1A]/[0.08] pt-2.5 text-base font-bold text-[#1C1C1A]">
              <span>Total</span>
              <span>{fmtMoney(totals.total)}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={totals.count === 0}
              onClick={handleAdd}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#1C1C1A]/15 bg-[#FAFAF7] px-5 text-sm font-semibold text-[#1C1C1A] transition-all hover:bg-[#1C1C1A] hover:text-[#F0EEDF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {justAdded ? (
                <>
                  <Check className="h-4 w-4 text-[#15803D]" />
                  <span>Added to cart</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  <span>Add to cart</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={totals.count === 0}
              onClick={() =>
                onProceedToCheckout({
                  eventId: event.id,
                  items: selectedItems,
                })
              }
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#FE4A2A] px-6 text-sm font-semibold text-[#F0EEDF] transition-all hover:bg-[#1C1C1A] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>
                {totals.count === 0
                  ? 'Select a ticket to continue'
                  : `Checkout now · ${fmtMoney(totals.total)}`}
              </span>
              {totals.count > 0 && <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
