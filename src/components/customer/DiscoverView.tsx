import {useMemo, useState} from 'react';
import {Search} from 'lucide-react';
import type {ConcertEvent} from '../../types';
import {EventCard} from './CustomerHomeView';

interface DiscoverViewProps {
  events: ConcertEvent[];
  onOpenEvent: (evt: ConcertEvent) => void;
}

export function DiscoverView({events, onOpenEvent}: DiscoverViewProps) {
  const [query, setQuery] = useState('');

  const liveEvents = useMemo(
    () => events.filter((e) => e.status !== 'Draft'),
    [events],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return liveEvents;
    return liveEvents.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.artist.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q),
    );
  }, [liveEvents, query]);

  return (
    <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[34px] font-bold tracking-[-0.03em] text-[#1C1C1A]">
            All Events
          </h1>
          <p className="mt-1.5 text-sm text-[#1C1C1A]/65 max-w-xl">
            Every upcoming KUUNGA concert across Egypt. Instant single-use QR pass included with every booking.
          </p>
        </div>

        <label className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1C1C1A]/40" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search artist, venue, or city..."
            className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/12 bg-white pl-10 pr-4 text-sm text-[#1C1C1A] placeholder:text-[#1C1C1A]/40 shadow-card focus:border-[#16326F] focus:outline-none"
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#1C1C1A]/[0.09] bg-white p-14 text-center">
          <p className="text-base font-semibold text-[#1C1C1A]">
            No events match "{query}"
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-4 rounded-xl bg-[#1C1C1A] px-5 py-2.5 text-xs font-semibold text-[#F0EEDF] cursor-pointer"
          >
            Show all events
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((evt) => (
            <EventCard key={evt.id} event={evt} onClick={() => onOpenEvent(evt)} />
          ))}
        </div>
      )}
    </section>
  );
}
