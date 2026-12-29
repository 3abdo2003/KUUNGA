import {useState, type FormEvent} from 'react';
import {ArrowRight, Calendar, Check, MapPin} from 'lucide-react';
import type {ConcertEvent} from '../../types';
import {fmtMoney} from '../../data/mockData';
import {EventPoster} from '../EventPoster';
import {AdminAPI, getApiError} from '../../services/api';

interface CustomerHomeViewProps {
  events: ConcertEvent[];
  featuredEventId: string;
  onOpenEvent: (evt: ConcertEvent) => void;
}

export function EventCard({
  event,
  onClick,
}: {
  event: ConcertEvent;
  onClick: () => void;
}) {
  const remaining = Math.max(0, event.capacity - event.soldCount);
  const isSoldOut = event.status === 'Sold Out' || remaining === 0;
  const isLow = !isSoldOut && remaining <= 60;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#1C1C1A]/[0.08] bg-white text-left shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-[#16326F]"
    >
      <div className="aspect-[16/11] w-full overflow-hidden">
        <EventPoster
          displayWord={event.displayWord}
          artistCode={event.artistCode}
          editionLabel={event.editionLabel}
          dateLabel={event.dayLabel}
          theme={event.theme}
          coverImageUrl={event.coverImageUrl}
          className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#1C1C1A]/60">
            <span className="font-medium text-[#16326F]">
              {event.artist} <span aria-hidden="true">·</span> {event.city}
            </span>
            <span className="tabular-nums">
              {isSoldOut ? 'Sold Out' : isLow ? `${remaining} left` : `${remaining} open`}
            </span>
          </div>

          <h3 className="mt-1.5 text-[17px] font-semibold tracking-[-0.015em] text-[#1C1C1A] group-hover:text-[#16326F] transition-colors">
            {event.title}
          </h3>

          <div className="mt-1.5 space-y-0.5 text-[13px] text-[#1C1C1A]/65">
            <div className="tabular-nums">
              {event.date} <span aria-hidden="true">·</span> {event.time}
            </div>
            <div className="truncate">{event.venue}</div>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#1C1C1A]/[0.07] pt-3.5">
          <div className="text-[13px] text-[#1C1C1A]/65 tabular-nums">
            {isSoldOut ? (
              <span className="font-semibold text-[#B91C1C]">Waitlist open</span>
            ) : (
              <>
                From{' '}
                <span className="font-semibold text-[#1C1C1A]">
                  {fmtMoney(event.startingPrice)}
                </span>
              </>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#1C1C1A] transition-transform duration-200 group-hover:translate-x-0.5">
            <span>{isSoldOut ? 'Details' : 'Get tickets'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </button>
  );
}

export function CustomerHomeView({
  events,
  featuredEventId,
  onOpenEvent,
}: CustomerHomeViewProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subError, setSubError] = useState('');

  const liveEvents = events.filter((e) => e.status !== 'Draft' && e.status !== 'Archived' && e.status !== 'Cancelled');
  const featured =
    liveEvents.find((e) => e.id === featuredEventId) || liveEvents[0];

  const scrollToEvents = () => {
    document.getElementById('all-events')?.scrollIntoView({behavior: 'smooth'});
  };

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubError('');
    try {
      await AdminAPI.subscribeNewsletter(email.trim());
      setSubscribed(true);
      setEmail('');
    } catch (err) {
      setSubError(getApiError(err, 'Could not subscribe right now.'));
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Featured Concert Hero (selected by Admin + displays assigned media) */}
      {featured && (
        <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-6 pb-12">
          <div className="relative overflow-hidden rounded-[24px] bg-[#161513] text-[#F0EEDF] shadow-card">
            <EventPoster
              displayWord={featured.displayWord}
              artistCode={featured.artistCode}
              theme={featured.theme}
              coverImageUrl={featured.coverImageUrl}
              variant="hero"
              className="absolute inset-0 h-full w-full"
            />

            <div className="relative z-10 flex min-h-[430px] sm:min-h-[480px] max-w-2xl flex-col justify-between p-7 sm:p-11 lg:p-14">
              <div className="flex items-center gap-2.5 text-xs font-medium text-[#F0EEDF]/80">
                <span>Featured Concert</span>
                <span aria-hidden="true">·</span>
                <span>{featured.editionLabel}</span>
              </div>

              <div className="my-auto py-8 space-y-4">
                <div className="text-sm font-medium text-[#B1BFE2]">
                  {featured.artist} — Live in Egypt
                </div>
                <h1 className="text-[clamp(2.4rem,5vw,3.9rem)] font-bold tracking-[-0.035em] leading-[1.03] text-[#F0EEDF] text-balance">
                  {featured.title}
                </h1>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#F0EEDF]/85 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-[#FE4A2A]" />
                    {featured.date} · {featured.time} {featured.timezone}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-[#FE4A2A]" />
                    {featured.venue}, {featured.city}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenEvent(featured)}
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#FE4A2A] px-6 text-sm font-semibold text-[#F0EEDF] transition-all hover:bg-[#e53e20] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <span>Get Tickets · From {fmtMoney(featured.startingPrice)}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={scrollToEvents}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#F0EEDF]/30 bg-[#1C1C1A]/40 px-6 text-sm font-medium text-[#F0EEDF] backdrop-blur-sm transition-colors hover:bg-[#F0EEDF]/15 whitespace-nowrap cursor-pointer"
                >
                  <span>Explore Events</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Single Clean "All Events" Grid (No Trending / No Categories / No Featured Venues) */}
      <section
        id="all-events"
        className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-8 scroll-mt-20"
      >
        <div className="mb-7 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[28px] font-bold tracking-[-0.025em] text-[#1C1C1A]">
              All Events
            </h2>
            <p className="mt-1 text-sm text-[#1C1C1A]/60">
              Upcoming KUUNGA concerts across Egypt. Select any event to view details and book passes.
            </p>
          </div>
          <span className="text-xs font-medium text-[#1C1C1A]/55 tabular-nums whitespace-nowrap">
            {liveEvents.length} concerts
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {liveEvents.map((evt) => (
            <EventCard key={evt.id} event={evt} onClick={() => onOpenEvent(evt)} />
          ))}
        </div>
      </section>

      {/* Subtle Newsletter Band */}
      <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-10 pb-16">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-[24px] bg-[#F0EEDF] border border-[#1C1C1A]/[0.08] p-8 sm:p-10">
          <div className="max-w-lg">
            <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#1C1C1A]">
              First access to Egypt drops
            </h2>
            <p className="mt-1.5 text-sm text-[#1C1C1A]/70">
              Get presale links for Cairo, El Gouna, and Alexandria before tickets sell out.
            </p>
          </div>

          {subscribed ? (
            <div className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#15803D] border border-[#15803D]/20">
              <Check className="h-4 w-4" />
              <span>You’re on the presale list</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex w-full md:w-auto flex-col sm:flex-row gap-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="h-11 sm:w-64 rounded-[10px] border border-[#1C1C1A]/15 bg-white px-4 text-sm text-[#1C1C1A] placeholder:text-[#1C1C1A]/40 focus:border-[#16326F] focus:outline-none"
              />
              <button
                type="submit"
                className="h-11 rounded-[10px] bg-[#1C1C1A] px-5 text-sm font-semibold text-[#F0EEDF] hover:bg-[#16326F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Notify me
              </button>
              {subError && <span className="text-xs text-[#B91C1C] self-center">{subError}</span>}
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
