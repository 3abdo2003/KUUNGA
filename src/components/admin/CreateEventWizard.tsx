import {useState, type ChangeEvent} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  MapPin,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {ConcertEvent, EventStatus, PosterTheme, TicketTier, TierStatus} from '../../types';
import {fmtMoney} from '../../data/mockData';
import {EventPoster} from '../EventPoster';

interface CreateEventWizardProps {
  initialEvent?: ConcertEvent | null;
  isInitiallyFeatured?: boolean;
  onClose: () => void;
  onSaveEvent: (event: ConcertEvent, setAsFeatured: boolean) => void;
}

const STEPS = [
  'Basic info',
  'Schedule',
  'Venue & Maps',
  'Ticket prices',
  'Media',
  'Policies',
  'Review',
];

const THEME_SWATCHES: {id: PosterTheme; label: string; color: string}[] = [
  {id: 'vermilion', label: 'Vermilion', color: '#FE4A2A'},
  {id: 'midnight', label: 'Midnight', color: '#16326F'},
  {id: 'obsidian', label: 'Obsidian', color: '#1C1C1A'},
  {id: 'mist', label: 'Mist Blue', color: '#B1BFE2'},
  {id: 'aurora', label: 'Aurora', color: '#3B429F'},
];

interface DraftTier {
  id: string;
  name: string;
  price: number;
  allocated: number;
  sold: number;
  reserved: number;
  limitPerOrder: number;
  status: TierStatus;
  description: string;
  perks: string[];
}

export function CreateEventWizard({
  initialEvent = null,
  isInitiallyFeatured = false,
  onClose,
  onSaveEvent,
}: CreateEventWizardProps) {
  const isEditing = Boolean(initialEvent);
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState(initialEvent?.title || 'RHYTHM Live: Zamalek Rooftop');
  const [artist, setArtist] = useState(initialEvent?.artist || 'GVBS x Mina K');
  const [category, setCategory] = useState<ConcertEvent['category']>(
    initialEvent?.category || 'Electronic',
  );
  const [status, setStatus] = useState<EventStatus>(initialEvent?.status || 'Published');
  const [description, setDescription] = useState(
    initialEvent?.description ||
      'Rooftop live session overlooking the Nile featuring quadraphonic sound and synchronized stage lighting.',
  );
  const [date, setDate] = useState(initialEvent?.isoDate || '2027-04-24');
  const [doors, setDoors] = useState(initialEvent?.doorsTime || '18:30');
  const [start, setStart] = useState(initialEvent?.time || '20:00');
  const [end, setEnd] = useState(initialEvent?.endTime || '01:00');
  const [venue, setVenue] = useState(initialEvent?.venue || 'Cairo Tower Terrace');
  const [city, setCity] = useState(initialEvent?.city || 'Cairo');
  const [address, setAddress] = useState(initialEvent?.address || 'Zamalek, Cairo, Egypt');
  const [mapsUrl, setMapsUrl] = useState(
    initialEvent?.mapsUrl || 'https://maps.google.com/?q=Zamalek+Cairo+Egypt',
  );
  const [theme, setTheme] = useState<PosterTheme>(initialEvent?.theme || 'midnight');
  const [coverImageUrl, setCoverImageUrl] = useState<string>(initialEvent?.coverImageUrl || '');
  const [setAsFeatured, setSetAsFeatured] = useState(isInitiallyFeatured);
  const [ageRestriction, setAgeRestriction] = useState(
    initialEvent?.ageRestriction || '21+ with valid National ID or Passport',
  );
  const [refundPolicy, setRefundPolicy] = useState(
    initialEvent?.refundPolicy ||
      'Full refunds up to 7 days prior to doors. Free name transfers up to 2 hours before showtime.',
  );
  const [tiers, setTiers] = useState<DraftTier[]>(() => {
    if (initialEvent?.tiers.length) {
      return initialEvent.tiers.map((t) => ({
        id: t.id,
        name: t.name,
        price: t.price,
        allocated: t.allocated,
        sold: t.sold,
        reserved: t.reserved,
        limitPerOrder: t.limitPerOrder,
        status: t.status,
        description: t.description,
        perks: t.perks,
      }));
    }
    return [
      {
        id: 't1',
        name: 'Early Bird',
        price: 650,
        allocated: 100,
        sold: 0,
        reserved: 0,
        limitPerOrder: 4,
        status: 'Active',
        description: 'Early release standing ticket.',
        perks: ['Single-use QR pass'],
      },
      {
        id: 't2',
        name: 'Regular Standing',
        price: 900,
        allocated: 280,
        sold: 0,
        reserved: 0,
        limitPerOrder: 6,
        status: 'Active',
        description: 'Standard floor access.',
        perks: ['Single-use QR pass'],
      },
      {
        id: 't3',
        name: 'VIP Lounge',
        price: 1800,
        allocated: 70,
        sold: 0,
        reserved: 0,
        limitPerOrder: 4,
        status: 'Active',
        description: 'Elevated lounge viewing and fast-track entry.',
        perks: ['Fast-track lane', 'Single-use QR pass'],
      },
    ];
  });

  const totalCapacity = tiers.reduce((s, t) => s + Math.max(0, t.allocated), 0);
  const minPrice = tiers.length > 0 ? Math.min(...tiers.map((t) => t.price)) : 0;

  const updateTier = (id: string, patch: Partial<DraftTier>) => {
    setTiers((prev) => prev.map((t) => (t.id === id ? {...t, ...patch} : t)));
  };

  const addTier = () => {
    setTiers((prev) => [
      ...prev,
      {
        id: `t-${Date.now()}`,
        name: 'Backstage Pass',
        price: 2500,
        allocated: 40,
        sold: 0,
        reserved: 0,
        limitPerOrder: 2,
        status: 'Active',
        description: 'VIP backstage hospitality and artist lounge access.',
        perks: ['Single-use QR pass'],
      },
    ]);
  };

  const removeTier = (id: string) => {
    setTiers((prev) => (prev.length > 1 ? prev.filter((t) => t.id !== id) : prev));
  };

  const handleImageFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    const parsedTiers: TicketTier[] = tiers.map((t) => ({
      id: t.id,
      name: t.name.trim() || 'Standard',
      price: Math.max(0, t.price),
      description: t.description || `${t.name} entry pass for ${title}.`,
      perks: t.perks.length ? t.perks : ['Single-use QR pass'],
      allocated: Math.max(t.sold, Math.max(1, t.allocated)),
      sold: t.sold,
      reserved: t.reserved,
      limitPerOrder: Math.max(1, t.limitPerOrder),
      windowLabel: t.status === 'Sold Out' ? 'Sold out' : t.status === 'Paused' ? 'Paused' : 'On sale now',
      status: t.status,
    }));

    const d = new Date(date + 'T00:00:00');
    const formattedDate = Number.isNaN(d.getTime())
      ? initialEvent?.date || date
      : d.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
    const dayLabel = Number.isNaN(d.getTime())
      ? initialEvent?.dayLabel || 'NEW'
      : d.toLocaleDateString('en-US', {month: 'short', day: '2-digit'}).toUpperCase();

    const soldCount = parsedTiers.reduce((s, t) => s + t.sold, 0);

    const savedEvent: ConcertEvent = {
      id: initialEvent?.id || `evt-${Date.now()}`,
      title: title.trim() || 'New KUUNGA Concert',
      displayWord:
        initialEvent?.displayWord || (title.trim().split(' ')[0] || 'LIVE').toUpperCase(),
      artist: artist.trim() || 'KUUNGA Artist',
      artistCode:
        initialEvent?.artistCode ||
        (artist.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4) || 'KNG').toUpperCase(),
      lineup: initialEvent?.lineup?.length
        ? initialEvent.lineup
        : [artist.trim() || 'KUUNGA Artist'],
      category,
      date: formattedDate,
      isoDate: date,
      dayLabel,
      time: start,
      doorsTime: doors,
      endTime: end,
      timezone: 'EET',
      venue: venue.trim() || 'Cairo Venue',
      address: address.trim() || `${city}, Egypt`,
      city: city.trim() || 'Cairo',
      mapsUrl: mapsUrl.trim() || undefined,
      coverImageUrl: coverImageUrl || undefined,
      capacity: Math.max(1, totalCapacity),
      soldCount,
      checkedInCount: initialEvent?.checkedInCount || 0,
      startingPrice: Math.max(0, minPrice),
      theme,
      status,
      editionLabel: initialEvent?.editionLabel || 'NEW',
      ageRestriction,
      description,
      entryRequirements:
        initialEvent?.entryRequirements ||
        'Present your single-use digital QR pass or ticket code at entrance.',
      accessibilityNote:
        initialEvent?.accessibilityNote || 'Step-free access available on request.',
      refundPolicy,
      featured: setAsFeatured,
      tiers: parsedTiers,
    };

    onSaveEvent(savedEvent, setAsFeatured);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1C1A]/55 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Edit event' : 'Create event wizard'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="my-auto w-full max-w-3xl overflow-hidden rounded-[20px] border border-[#1C1C1A]/10 bg-white shadow-2xl animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1C1C1A]/[0.08] px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#1C1C1A]">
              {isEditing ? `Edit event — ${initialEvent?.title}` : 'Create new event'}
            </h2>
            <p className="text-xs text-[#1C1C1A]/55">
              Step {step + 1} of {STEPS.length} — {STEPS[step]}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wizard"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1C1C1A]/10 text-[#1C1C1A]/70 hover:bg-[#FAFAF7] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Strip */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#1C1C1A]/[0.08] bg-[#FAFAF7] px-6 py-3">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                idx === step
                  ? 'bg-[#1C1C1A] text-[#F0EEDF]'
                  : idx < step
                    ? 'text-[#15803D]'
                    : 'text-[#1C1C1A]/50 hover:text-[#1C1C1A]'
              }`}
            >
              <span className="font-mono text-[10px]">
                {idx < step ? <Check className="h-3 w-3" /> : idx + 1}
              </span>
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Step Body */}
        <div className="min-h-[360px] max-h-[65vh] overflow-y-auto p-6 sm:p-7">
          {step === 0 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                  Event name
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm focus:border-[#16326F] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                    Headline artist
                  </label>
                  <input
                    value={artist}
                    onChange={(e) => setArtist(e.target.value)}
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm focus:border-[#16326F] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ConcertEvent['category'])}
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm"
                  >
                    <option value="Electronic">Electronic</option>
                    <option value="Showcase">Showcase</option>
                    <option value="Club Night">Club Night</option>
                    <option value="Live Band">Live Band</option>
                    <option value="Festival">Festival</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as EventStatus)}
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm"
                  >
                    <option value="Published">Published</option>
                    <option value="Sales Paused">Sales Paused</option>
                    <option value="Sold Out">Sold Out</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                  Event description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] p-3.5 text-sm focus:border-[#16326F] focus:bg-white focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-[#1C1C1A]/10 bg-[#FAFAF7] px-4 py-3 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={setAsFeatured}
                  onChange={(e) => setSetAsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[#FE4A2A]"
                />
                <Star className="h-4 w-4 text-[#FE4A2A]" />
                <span className="font-medium text-[#1C1C1A]">
                  Feature this concert in the homepage hero banner
                </span>
              </label>
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Event date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Timezone</label>
                <input
                  readOnly
                  value="Africa/Cairo (EET)"
                  className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/10 bg-[#F0EEDF]/60 px-3.5 text-sm text-[#1C1C1A]/75"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Doors open</label>
                <input
                  type="time"
                  value={doors}
                  onChange={(e) => setDoors(e.target.value)}
                  className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Show start / end</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="time"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                  />
                  <input
                    type="time"
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Venue name</label>
                  <input
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="e.g. Cairo Jazz Club 610"
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">City (Egypt)</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm"
                  >
                    <option value="Cairo">Cairo</option>
                    <option value="New Cairo">New Cairo</option>
                    <option value="Sheikh Zayed">Sheikh Zayed</option>
                    <option value="Alexandria">Alexandria</option>
                    <option value="El Gouna">El Gouna</option>
                    <option value="North Coast">North Coast (Sahel)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Street address</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Google Maps link (paste URL)
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#16326F]" />
                  <input
                    type="url"
                    value={mapsUrl}
                    onChange={(e) => setMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/?q=..."
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] pl-10 pr-3.5 text-sm text-[#1C1C1A] focus:border-[#16326F] focus:bg-white focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#1C1C1A]/50">
                  Customers can tap this link directly from the Event Details page for directions.
                </p>
              </div>
            </div>
          )}

          {/* TICKET PRICES & QUANTITIES — NO SERVICE FEES */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#1C1C1A]">Ticket categories & final price (EGP)</h3>
                  <p className="text-xs text-[#1C1C1A]/55">
                    No service fees — customers pay the exact price set here. Total capacity:{' '}
                    <span className="font-mono font-semibold text-[#1C1C1A]">{totalCapacity}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addTier}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#16326F] px-3.5 text-xs font-semibold text-[#F0EEDF] hover:bg-[#1C1C1A] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add category</span>
                </button>
              </div>

              <div className="space-y-3">
                {tiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="grid grid-cols-1 sm:grid-cols-[1.5fr_0.9fr_0.8fr_0.9fr_auto] items-end gap-3 rounded-xl border border-[#1C1C1A]/10 bg-[#FAFAF7] p-3.5"
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1C1C1A]/60 mb-1">
                        Category name
                      </label>
                      <input
                        value={tier.name}
                        onChange={(e) => updateTier(tier.id, {name: e.target.value})}
                        className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-white px-3 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1C1C1A]/60 mb-1">
                        Price (EGP)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={tier.price}
                        onChange={(e) => updateTier(tier.id, {price: Number(e.target.value)})}
                        className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-white px-3 font-mono text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1C1C1A]/60 mb-1">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min={Math.max(1, tier.sold)}
                        value={tier.allocated}
                        onChange={(e) => updateTier(tier.id, {allocated: Number(e.target.value)})}
                        className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-white px-3 font-mono text-xs tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1C1C1A]/60 mb-1">
                        Status
                      </label>
                      <select
                        value={tier.status}
                        onChange={(e) =>
                          updateTier(tier.id, {status: e.target.value as TierStatus})
                        }
                        className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-white px-2.5 text-xs font-medium"
                      >
                        <option value="Active">Active</option>
                        <option value="Low Stock">Low Stock</option>
                        <option value="Paused">Paused</option>
                        <option value="Sold Out">Sold Out</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeTier(tier.id)}
                      disabled={tiers.length <= 1 || tier.sold > 0}
                      title={tier.sold > 0 ? 'Cannot remove a tier with sold tickets' : 'Remove category'}
                      aria-label="Remove tier"
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#1C1C1A]/12 bg-white text-[#B91C1C] hover:bg-[#B91C1C]/10 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MEDIA UPLOAD + FEATURED PREVIEW */}
          {step === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-6 items-start">
              <div className="space-y-2">
                <EventPoster
                  displayWord={title.split(' ')[0] || 'LIVE'}
                  artistCode={initialEvent?.artistCode || 'NEW'}
                  dateLabel={date.slice(5)}
                  theme={theme}
                  coverImageUrl={coverImageUrl || undefined}
                  className="aspect-[16/11] w-full rounded-2xl"
                />
                <div className="text-[11px] text-[#1C1C1A]/55 text-center">
                  Preview on event card & featured hero
                </div>
              </div>

              <div className="space-y-4">
                <label className="block rounded-xl border border-dashed border-[#1C1C1A]/25 bg-[#FAFAF7] p-6 text-center cursor-pointer hover:border-[#16326F] transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="sr-only"
                  />
                  <ImagePlus className="mx-auto h-7 w-7 text-[#16326F]" />
                  <p className="mt-2 text-xs font-semibold text-[#1C1C1A]">
                    Upload event cover image
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#1C1C1A]/50">
                    Appears automatically in the Featured Concert hero and event card
                  </p>
                </label>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Or paste an image URL
                  </label>
                  <input
                    type="url"
                    value={coverImageUrl}
                    onChange={(e) => setCoverImageUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-10 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-xs focus:border-[#16326F] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <div className="text-xs font-semibold mb-2">Fallback poster color</div>
                  <div className="flex flex-wrap gap-2">
                    {THEME_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => {
                          setTheme(sw.id);
                          setCoverImageUrl('');
                        }}
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                          theme === sw.id && !coverImageUrl
                            ? 'border-[#1C1C1A] bg-[#1C1C1A] text-[#F0EEDF]'
                            : 'border-[#1C1C1A]/15 bg-white text-[#1C1C1A]'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{backgroundColor: sw.color}}
                        />
                        <span>{sw.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Age restriction</label>
                <input
                  value={ageRestriction}
                  onChange={(e) => setAgeRestriction(e.target.value)}
                  className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Refund & cancellation policy</label>
                <textarea
                  rows={3}
                  value={refundPolicy}
                  onChange={(e) => setRefundPolicy(e.target.value)}
                  className="w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] p-3.5 text-sm"
                />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-6 items-center rounded-2xl border border-[#1C1C1A]/[0.08] bg-[#FAFAF7] p-5">
                <EventPoster
                  displayWord={title.split(' ')[0] || 'LIVE'}
                  artistCode={initialEvent?.artistCode || 'NEW'}
                  dateLabel={date.slice(5)}
                  theme={theme}
                  coverImageUrl={coverImageUrl || undefined}
                  className="aspect-[16/11] w-full rounded-xl"
                />
                <div className="space-y-2 text-sm">
                  <div className="text-xs font-semibold text-[#16326F]">
                    {category} · {status} {setAsFeatured ? '· Featured Hero' : ''}
                  </div>
                  <h3 className="text-xl font-bold text-[#1C1C1A]">{title}</h3>
                  <div className="text-[#1C1C1A]/75">{artist}</div>
                  <div className="text-xs text-[#1C1C1A]/65 tabular-nums">
                    {date} · Doors {doors} · Start {start} EET
                  </div>
                  <div className="text-xs text-[#1C1C1A]/65">
                    {venue}, {city} · {totalCapacity} tickets · From {fmtMoney(minPrice)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#1C1C1A]/[0.08] bg-[#FAFAF7] px-6 py-4">
          <button
            type="button"
            onClick={() => (step === 0 ? onClose() : setStep((s) => s - 1))}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-[#1C1C1A]/15 bg-white px-4 text-xs font-semibold text-[#1C1C1A] hover:bg-[#FAFAF7] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{step === 0 ? 'Cancel' : 'Previous'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              step === STEPS.length - 1 ? handleSave() : setStep((s) => s + 1)
            }
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#FE4A2A] px-5 text-xs font-semibold text-[#F0EEDF] hover:bg-[#1C1C1A] transition-colors cursor-pointer"
          >
            <span>
              {step === STEPS.length - 1
                ? isEditing
                  ? 'Save changes'
                  : 'Publish event'
                : 'Continue'}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
