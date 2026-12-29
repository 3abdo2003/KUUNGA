import {useMemo, useState} from 'react';
import {Search} from 'lucide-react';
import type {ConcertEvent, EventCategory} from '../../types';
import {EventCard} from './CustomerHomeView';

interface DiscoverViewProps {
  events: ConcertEvent[];
  onOpenEvent: (evt: ConcertEvent) => void;
}

const CATEGORIES: EventCategory[] = ['All', 'Electronic', 'Live Band', 'Club Night', 'Showcase', 'Festival'];

export function DiscoverView({events, onOpenEvent}: DiscoverViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<EventCategory>('All');
  const [availability, setAvailability] = useState<'all' | 'available' | 'sold_out'>('all');

  const liveEvents = useMemo(
    () => events.filter((e) => e.status !== 'Draft' && e.status !== 'Archived' && e.status !== 'Cancelled'),
    [events],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return liveEvents.filter((e) => {
      if (category !== 'All' && e.category !== category) return false;
      const remaining = Math.max(0, e.capacity - e.soldCount);
      if (availability === 'available' && (e.status === 'Sold Out' || remaining === 0)) return false;
      if (availability === 'sold_out' && e.status !== 'Sold Out' && remaining > 0) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.artist.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q)
      );
    });
  }, [liveEvents, query, category, availability]);

  return (
    <section className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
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

      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#1C1C1A] text-[#F0EEDF]'
                  : 'border border-[#1C1C1A]/12 bg-white text-[#1C1C1A]/70 hover:bg-[#F0EEDF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value as 'all' | 'available' | 'sold_out')}
          aria-label="Filter by availability"
          className="h-9 rounded-lg border border-[#1C1C1A]/12 bg-white px-3 text-xs font-medium text-[#1C1C1A]"
        >
          <option value="all">All availability</option>
          <option value="available">Available now</option>
          <option value="sold_out">Sold out</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#1C1C1A]/[0.09] bg-white p-14 text-center">
          <p className="text-base font-semibold text-[#1C1C1A]">
            No events match your current filters
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
              setAvailability('all');
            }}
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
