import {useMemo, useState} from 'react';
import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Edit3,
  ExternalLink,
  Eye,
  LayoutDashboard,
  Mail,
  MapPin,
  Menu,
  Percent,
  Plus,
  QrCode,
  Search,
  Star,
  Ticket,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminSection,
  ConcertEvent,
  MockCustomer,
  MockOrder,
  MockPromoCode,
  MockStaffMember,
  TierStatus,
} from '../../types';
import {
  MOCK_CUSTOMERS,
  MOCK_ORDERS,
  MOCK_STAFF,
  REVENUE_SERIES,
  fmtMoney,
} from '../../data/mockData';
import {KuungaEmblem} from '../BrandMark';
import {EventPoster} from '../EventPoster';
import {CreateEventWizard} from './CreateEventWizard';
import {
  CheckInsView,
  PromotionsManagerView,
  StaffManagerView,
} from './AdminSubViews';

interface AdminDashboardViewProps {
  events: ConcertEvent[];
  promos: MockPromoCode[];
  featuredEventId: string;
  onSetFeatured: (eventId: string) => void;
  onSaveEvent: (event: ConcertEvent, setAsFeatured: boolean) => void;
  onUpdateTier: (
    eventId: string,
    tierId: string,
    patch: {price: number; allocated: number; status: TierStatus; name: string},
  ) => void;
  onAddTier: (eventId: string) => void;
  onSavePromo: (promo: MockPromoCode) => void;
  onDeletePromo: (id: string) => void;
}

const NAV_ITEMS: {id: AdminSection; label: string; icon: typeof LayoutDashboard}[] = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'events', label: 'Events', icon: Calendar},
  {id: 'tickets', label: 'Tickets & Pricing', icon: Ticket},
  {id: 'orders', label: 'Orders', icon: CreditCard},
  {id: 'customers', label: 'Customers', icon: Users},
  {id: 'checkins', label: 'Check-ins', icon: QrCode},
  {id: 'staff', label: 'Staff & Gates', icon: BarChart3},
  {id: 'promotions', label: 'Promotions', icon: Percent},
];

const PAGE_SIZE = 5;

function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: 'green' | 'amber' | 'red' | 'blue' | 'muted';
}) {
  const cls =
    tone === 'green'
      ? 'bg-[#15803D]/10 text-[#15803D]'
      : tone === 'amber'
        ? 'bg-[#B45309]/10 text-[#B45309]'
        : tone === 'red'
          ? 'bg-[#B91C1C]/10 text-[#B91C1C]'
          : tone === 'blue'
            ? 'bg-[#16326F]/10 text-[#16326F]'
            : 'bg-[#1C1C1A]/[0.06] text-[#1C1C1A]/65';
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${cls}`}>
      {label}
    </span>
  );
}

function eventRevenue(evt: ConcertEvent): number {
  return evt.tiers.reduce((sum, t) => sum + t.sold * t.price, 0);
}

function PaginationBar({
  page,
  totalPages,
  totalItems,
  onChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  onChange: (next: number) => void;
}) {
  const start = totalItems === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(totalItems, page * PAGE_SIZE);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1C1C1A]/[0.06] bg-[#FAFAF7] px-6 py-3 text-xs">
      <span className="text-[#1C1C1A]/60 tabular-nums">
        Showing <strong className="text-[#1C1C1A]">{start}–{end}</strong> of{' '}
        <strong className="text-[#1C1C1A]">{totalItems}</strong>
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#1C1C1A]/15 bg-white px-2.5 font-semibold text-[#1C1C1A] disabled:opacity-35 cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Prev</span>
        </button>
        {Array.from({length: totalPages}, (_, i) => i + 1).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`h-8 w-8 rounded-lg font-mono text-xs font-semibold cursor-pointer ${
              p === page
                ? 'bg-[#1C1C1A] text-[#F0EEDF]'
                : 'border border-[#1C1C1A]/12 bg-white text-[#1C1C1A]/75 hover:bg-[#F0EEDF]'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#1C1C1A]/15 bg-white px-2.5 font-semibold text-[#1C1C1A] disabled:opacity-35 cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function AdminDashboardView({
  events,
  promos,
  featuredEventId,
  onSetFeatured,
  onSaveEvent,
  onUpdateTier,
  onAddTier,
  onSavePromo,
  onDeletePromo,
}: AdminDashboardViewProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Event create/edit/inspect state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ConcertEvent | null>(null);
  const [inspectEventId, setInspectEventId] = useState<string | null>(null);
  const inspectEvent = events.find((e) => e.id === inspectEventId) || null;

  // Tier editing modal state
  const [editingTier, setEditingTier] = useState<{
    eventId: string;
    tierId: string;
    name: string;
    price: number;
    sold: number;
    allocated: number;
    status: TierStatus;
  } | null>(null);

  // Orders filter + pagination state
  const [orderQuery, setOrderQuery] = useState('');
  const [orderEventFilter, setOrderEventFilter] = useState('all');
  const [orderPage, setOrderPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<MockOrder | null>(null);

  // Customers filter + sort + pagination state
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerTierFilter, setCustomerTierFilter] = useState<'all' | 'VIP' | 'Active'>('all');
  const [customerSort, setCustomerSort] = useState<'spend' | 'orders' | 'name'>('spend');
  const [customerPage, setCustomerPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState<MockCustomer | null>(null);

  // Staff local state
  const [staff, setStaff] = useState<MockStaffMember[]>(MOCK_STAFF);

  const totals = useMemo(() => {
    const capacity = events.reduce((s, e) => s + e.capacity, 0);
    const sold = events.reduce((s, e) => s + e.soldCount, 0);
    const checkedIn = events.reduce((s, e) => s + e.checkedInCount, 0);
    const revenue = events.reduce((s, e) => s + eventRevenue(e), 0);
    return {
      capacity,
      sold,
      remaining: Math.max(0, capacity - sold),
      checkedIn,
      notArrived: Math.max(0, sold - checkedIn),
      revenue,
    };
  }, [events]);

  const maxRev = Math.max(...REVENUE_SERIES.map((d) => d.value));

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return MOCK_ORDERS.filter((o) => {
      if (orderEventFilter !== 'all' && o.eventId !== orderEventFilter) return false;
      if (q) {
        return (
          o.id.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.phone.toLowerCase().includes(q) ||
          o.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orderQuery, orderEventFilter]);
  const orderTotalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safeOrderPage = Math.min(orderPage, orderTotalPages);
  const pagedOrders = filteredOrders.slice(
    (safeOrderPage - 1) * PAGE_SIZE,
    safeOrderPage * PAGE_SIZE,
  );

  // Filtered & Sorted Customers
  const filteredCustomers = useMemo(() => {
    const q = customerQuery.trim().toLowerCase();
    const list = MOCK_CUSTOMERS.filter((c) => {
      if (customerTierFilter !== 'all' && c.status !== customerTierFilter) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          (c.city || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (customerSort === 'spend') return b.totalSpend - a.totalSpend;
      if (customerSort === 'orders') return b.ordersCount - a.ordersCount;
      return a.name.localeCompare(b.name);
    });
  }, [customerQuery, customerTierFilter, customerSort]);
  const customerTotalPages = Math.max(1, Math.ceil(filteredCustomers.length / PAGE_SIZE));
  const safeCustomerPage = Math.min(customerPage, customerTotalPages);
  const pagedCustomers = filteredCustomers.slice(
    (safeCustomerPage - 1) * PAGE_SIZE,
    safeCustomerPage * PAGE_SIZE,
  );

  const handleSaveStaffMember = (member: MockStaffMember) => {
    setStaff((prev) => {
      const exists = prev.some((m) => m.id === member.id);
      return exists ? prev.map((m) => (m.id === member.id ? member : m)) : [member, ...prev];
    });
  };

  const handleDeleteStaffMember = (id: string) => {
    setStaff((prev) => prev.filter((m) => m.id !== id));
  };

  const openCreateEvent = () => {
    setEditingEvent(null);
    setWizardOpen(true);
  };

  const openEditEvent = (evt: ConcertEvent) => {
    setEditingEvent(evt);
    setWizardOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-[#FAFAF7] text-[#1C1C1A]">
      {/* Standalone Admin Left Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden'
        } lg:static lg:flex w-60 shrink-0 flex-col border-r border-[#1C1C1A]/[0.08] bg-white`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#1C1C1A]/[0.06] px-5">
          <div className="flex items-center gap-2.5">
            <KuungaEmblem className="h-5 w-5" color="#16326F" />
            <span className="text-sm font-bold tracking-tight text-[#1C1C1A]">
              KUUNGA Admin
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1 text-[#1C1C1A]/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-[9px] px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1C1C1A] text-[#F0EEDF]'
                    : 'text-[#1C1C1A]/70 hover:bg-[#FAFAF7] hover:text-[#1C1C1A]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#1C1C1A]/[0.06] p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#16326F] text-xs font-bold text-[#F0EEDF]">
              TM
            </div>
            <div className="min-w-0 text-xs">
              <div className="font-semibold text-[#1C1C1A] truncate">Tarek Mensah</div>
              <div className="text-[#1C1C1A]/50 truncate">Owner · Egypt</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <div className="sticky top-0 z-30 flex h-16 flex-wrap items-center justify-between gap-3 border-b border-[#1C1C1A]/[0.08] bg-white/95 backdrop-blur px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded-lg border border-[#1C1C1A]/15 p-2 text-[#1C1C1A]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="text-[18px] font-bold tracking-[-0.02em] text-[#1C1C1A] capitalize">
              {section === 'tickets'
                ? 'Tickets & Pricing (EGP)'
                : section === 'staff'
                  ? 'Staff & Gates'
                  : section === 'checkins'
                    ? 'Check-ins'
                    : section}
            </h1>
          </div>

          <button
            type="button"
            onClick={openCreateEvent}
            className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[#FE4A2A] px-3.5 text-xs font-semibold text-[#F0EEDF] hover:bg-[#1C1C1A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create event</span>
          </button>
        </div>

        <div className="p-5 sm:p-8 space-y-6 animate-fade-in">
          {/* OVERVIEW */}
          {section === 'overview' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {[
                  {label: 'Total revenue', value: fmtMoney(totals.revenue), meta: 'No service fees'},
                  {label: 'Tickets sold', value: totals.sold.toLocaleString(), meta: `of ${totals.capacity.toLocaleString()} total`},
                  {label: 'Tickets left', value: totals.remaining.toLocaleString(), meta: 'Across all Egypt shows'},
                  {label: 'Total orders', value: '1,482', meta: 'All paid · Confirmed'},
                  {label: 'Checked in', value: totals.checkedIn.toLocaleString(), meta: 'Total gate scans'},
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-[14px] border border-[#1C1C1A]/[0.08] bg-white p-4 shadow-card"
                  >
                    <div className="text-[11px] font-medium text-[#1C1C1A]/55">{k.label}</div>
                    <div className="mt-1.5 font-mono text-lg sm:text-xl font-bold tracking-tight text-[#1C1C1A] tabular-nums">
                      {k.value}
                    </div>
                    <div className="mt-1 text-[11px] text-[#16326F]">{k.meta}</div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#1C1C1A]/[0.08] bg-white shadow-card overflow-hidden">
                <div className="px-6 py-4 border-b border-[#1C1C1A]/[0.06]">
                  <h2 className="text-sm font-bold text-[#1C1C1A]">Sales by concert</h2>
                  <p className="text-xs text-[#1C1C1A]/55">
                    Tickets sold, remaining inventory, and revenue per event. Click any row for details.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#1C1C1A]/[0.06] bg-[#FAFAF7] font-semibold text-[#1C1C1A]/55">
                        <th className="px-6 py-3.5">Concert</th>
                        <th className="px-4 py-3.5 text-right">Sold</th>
                        <th className="px-4 py-3.5 text-right">Left</th>
                        <th className="px-4 py-3.5 text-right">Total Cap</th>
                        <th className="px-4 py-3.5">Progress</th>
                        <th className="px-4 py-3.5 text-right">Revenue</th>
                        <th className="px-6 py-3.5 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C1C1A]/[0.05]">
                      {events.map((evt) => {
                        const left = Math.max(0, evt.capacity - evt.soldCount);
                        const pct = Math.min(100, Math.round((evt.soldCount / Math.max(1, evt.capacity)) * 100));
                        const isFeatured = evt.id === featuredEventId;
                        return (
                          <tr
                            key={evt.id}
                            onClick={() => setInspectEventId(evt.id)}
                            className="cursor-pointer hover:bg-[#FAFAF7]"
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2 font-semibold text-[#1C1C1A] text-sm">
                                <span>{evt.title}</span>
                                {isFeatured && (
                                  <span className="inline-flex items-center gap-1 rounded bg-[#FE4A2A]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#FE4A2A]">
                                    <Star className="h-2.5 w-2.5 fill-[#FE4A2A]" />
                                    Featured
                                  </span>
                                )}
                              </div>
                              <div className="text-[#16326F]">
                                {evt.date} · {evt.city}
                              </div>
                            </td>
                            <td className="px-4 py-4 text-right font-mono font-bold text-[#1C1C1A] tabular-nums">
                              {evt.soldCount}
                            </td>
                            <td className="px-4 py-4 text-right font-mono font-medium text-[#1C1C1A]/75 tabular-nums">
                              {left}
                            </td>
                            <td className="px-4 py-4 text-right font-mono text-[#1C1C1A]/55 tabular-nums">
                              {evt.capacity}
                            </td>
                            <td className="px-4 py-4 w-32">
                              <div className="flex items-center gap-2">
                                <div className="h-2 flex-1 rounded-full bg-[#1C1C1A]/[0.08] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${pct >= 100 ? 'bg-[#FE4A2A]' : 'bg-[#16326F]'}`}
                                    style={{width: `${pct}%`}}
                                  />
                                </div>
                                <span className="font-mono text-[10px] text-[#1C1C1A]/60 tabular-nums w-8 text-right">
                                  {pct}%
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-right font-mono font-bold text-[#16326F] tabular-nums">
                              {fmtMoney(eventRevenue(evt))}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <span className="font-semibold text-[#16326F] hover:underline">
                                View tiers
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-6 shadow-card">
                <div className="mb-6">
                  <h2 className="text-sm font-bold text-[#1C1C1A]">Monthly revenue (EGP)</h2>
                  <p className="text-xs text-[#1C1C1A]/55">Gross ticket sales across Egypt events</p>
                </div>

                <div className="h-44 flex items-end gap-4 pt-3">
                  {REVENUE_SERIES.map((pt) => {
                    const pct = Math.round((pt.value / maxRev) * 100);
                    return (
                      <div key={pt.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <span className="font-mono text-[10px] text-[#1C1C1A]/55 tabular-nums">
                          {(pt.value / 1000).toFixed(0)}k
                        </span>
                        <div className="w-full max-w-[54px] flex-1 flex items-end rounded-t-lg bg-[#F0EEDF]/60 overflow-hidden">
                          <div
                            className="w-full rounded-t-lg bg-[#16326F] transition-all duration-300 hover:bg-[#FE4A2A]"
                            style={{height: `${pct}%`}}
                          />
                        </div>
                        <span className="text-[11px] font-medium text-[#1C1C1A]/65">{pt.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* EVENTS (View Details + Edit + Set Featured + Google Maps) */}
          {section === 'events' && (
            <div className="overflow-x-auto rounded-2xl border border-[#1C1C1A]/[0.08] bg-white shadow-card">
              <table className="w-full min-w-[920px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1C1C1A]/[0.06] bg-[#FAFAF7] font-semibold text-[#1C1C1A]/55">
                    <th className="px-6 py-3.5">Event</th>
                    <th className="px-4 py-3.5">Date & Location</th>
                    <th className="px-4 py-3.5 text-right">Sold / Cap</th>
                    <th className="px-4 py-3.5 text-right">Revenue</th>
                    <th className="px-4 py-3.5 text-center">Hero</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C1C1A]/[0.05]">
                  {events.map((e) => {
                    const isFeatured = e.id === featuredEventId;
                    return (
                      <tr key={e.id} className="hover:bg-[#FAFAF7]">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-[#1C1C1A] text-sm">{e.title}</div>
                          <div className="text-[#16326F]">{e.artist}</div>
                        </td>
                        <td className="px-4 py-4 text-[#1C1C1A]/70 tabular-nums">
                          <div className="font-medium text-[#1C1C1A]">{e.date}</div>
                          <div className="flex items-center gap-1.5">
                            <span>{e.venue}, {e.city}</span>
                            {e.mapsUrl && (
                              <a
                                href={e.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-0.5 text-[#16326F] hover:text-[#FE4A2A]"
                                title="Open in Google Maps"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums">
                          {e.soldCount} / {e.capacity}
                        </td>
                        <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums">
                          {fmtMoney(eventRevenue(e))}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <button
                            type="button"
                            onClick={() => onSetFeatured(e.id)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                              isFeatured
                                ? 'bg-[#FE4A2A] text-[#F0EEDF]'
                                : 'border border-[#1C1C1A]/15 bg-white text-[#1C1C1A]/75 hover:border-[#FE4A2A] hover:text-[#FE4A2A]'
                            }`}
                          >
                            <Star className={`h-3 w-3 ${isFeatured ? 'fill-[#F0EEDF]' : ''}`} />
                            <span>{isFeatured ? 'Featured' : 'Feature'}</span>
                          </button>
                        </td>
                        <td className="px-4 py-4 text-center">
                          <StatusBadge
                            label={e.status}
                            tone={
                              e.status === 'Published'
                                ? 'green'
                                : e.status === 'Sold Out'
                                  ? 'red'
                                  : e.status === 'Sales Paused'
                                    ? 'amber'
                                    : 'muted'
                            }
                          />
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInspectEventId(e.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#1C1C1A]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#1C1C1A] hover:bg-[#F0EEDF] cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditEvent(e)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1C1C1A] px-2.5 py-1.5 text-[11px] font-semibold text-[#F0EEDF] hover:bg-[#16326F] cursor-pointer"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TICKETS & PRICING (Detailed, No Fees, Reversible Status!) */}
          {section === 'tickets' && (
            <div className="space-y-6">
              {events.map((evt) => {
                const evtRev = eventRevenue(evt);
                const evtPct = Math.min(100, Math.round((evt.soldCount / Math.max(1, evt.capacity)) * 100));
                const evtLeft = Math.max(0, evt.capacity - evt.soldCount);
                return (
                  <div
                    key={evt.id}
                    className="overflow-hidden rounded-2xl border border-[#1C1C1A]/[0.08] bg-white shadow-card"
                  >
                    {/* Rich Event Summary Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1C1C1A]/[0.06] bg-[#FAFAF7] px-6 py-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-bold text-sm text-[#1C1C1A]">{evt.title}</h2>
                          <StatusBadge
                            label={evt.status}
                            tone={evt.status === 'Published' ? 'green' : evt.status === 'Sold Out' ? 'red' : 'amber'}
                          />
                        </div>
                        <div className="mt-0.5 text-xs text-[#1C1C1A]/55 tabular-nums">
                          {evt.date} · {evt.venue}, {evt.city}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-5 text-xs tabular-nums">
                        <div>
                          <div className="text-[10px] text-[#1C1C1A]/50">Sold / Left</div>
                          <div className="font-mono font-bold text-[#1C1C1A]">
                            {evt.soldCount} / {evtLeft} left ({evtPct}%)
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[#1C1C1A]/50">Event Revenue</div>
                          <div className="font-mono font-bold text-[#16326F]">{fmtMoney(evtRev)}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddTier(evt.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#1C1C1A]/15 bg-white px-3 text-[11px] font-semibold text-[#1C1C1A] hover:bg-[#1C1C1A] hover:text-[#F0EEDF] cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add category</span>
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[780px] text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#1C1C1A]/[0.05] font-semibold text-[#1C1C1A]/55">
                            <th className="px-6 py-3">Category</th>
                            <th className="px-4 py-3 text-right">Final Price</th>
                            <th className="px-4 py-3">Availability</th>
                            <th className="px-4 py-3 text-right">Revenue</th>
                            <th className="px-4 py-3 text-center">Status (reversible)</th>
                            <th className="px-6 py-3 text-right">Edit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1C1C1A]/[0.05]">
                          {evt.tiers.map((t) => {
                            const left = Math.max(0, t.allocated - t.sold);
                            const pct = Math.min(100, Math.round((t.sold / Math.max(1, t.allocated)) * 100));
                            return (
                              <tr key={t.id} className="hover:bg-[#FAFAF7]/60">
                                <td className="px-6 py-3.5">
                                  <div className="font-semibold text-[#1C1C1A]">{t.name}</div>
                                  <div className="text-[11px] text-[#1C1C1A]/50">
                                    Max {t.limitPerOrder} per order
                                  </div>
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono font-bold text-[#1C1C1A] tabular-nums">
                                  {fmtMoney(t.price)}
                                </td>
                                <td className="px-4 py-3.5 w-48">
                                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1">
                                    <span className="font-semibold text-[#1C1C1A]">
                                      {t.sold} / {t.allocated}
                                    </span>
                                    <span className="text-[#1C1C1A]/55">{left} left</span>
                                  </div>
                                  <div className="h-1.5 w-full rounded-full bg-[#1C1C1A]/[0.08] overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${
                                        t.status === 'Sold Out' || left === 0
                                          ? 'bg-[#B91C1C]'
                                          : t.status === 'Paused'
                                            ? 'bg-[#1C1C1A]/35'
                                            : pct >= 80
                                              ? 'bg-[#B45309]'
                                              : 'bg-[#16326F]'
                                      }`}
                                      style={{width: `${pct}%`}}
                                    />
                                  </div>
                                </td>
                                <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#16326F] tabular-nums">
                                  {fmtMoney(t.sold * t.price)}
                                </td>
                                <td className="px-4 py-3.5 text-center">
                                  <select
                                    value={t.status}
                                    onChange={(e) =>
                                      onUpdateTier(evt.id, t.id, {
                                        name: t.name,
                                        price: t.price,
                                        allocated: t.allocated,
                                        status: e.target.value as TierStatus,
                                      })
                                    }
                                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                                      t.status === 'Active'
                                        ? 'border-[#15803D]/25 bg-[#15803D]/10 text-[#15803D]'
                                        : t.status === 'Low Stock'
                                          ? 'border-[#B45309]/25 bg-[#B45309]/10 text-[#B45309]'
                                          : t.status === 'Sold Out'
                                            ? 'border-[#B91C1C]/25 bg-[#B91C1C]/10 text-[#B91C1C]'
                                            : 'border-[#1C1C1A]/15 bg-[#1C1C1A]/[0.06] text-[#1C1C1A]/70'
                                    }`}
                                  >
                                    <option value="Active">Active</option>
                                    <option value="Low Stock">Low Stock</option>
                                    <option value="Paused">Paused</option>
                                    <option value="Sold Out">Sold Out</option>
                                  </select>
                                </td>
                                <td className="px-6 py-3.5 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingTier({
                                        eventId: evt.id,
                                        tierId: t.id,
                                        name: t.name,
                                        price: t.price,
                                        sold: t.sold,
                                        allocated: t.allocated,
                                        status: t.status,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#1C1C1A]/15 px-2.5 py-1 text-[11px] font-semibold text-[#1C1C1A] hover:bg-[#1C1C1A] hover:text-[#F0EEDF] cursor-pointer"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                    <span>Edit</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ORDERS (Filters + Pagination) */}
          {section === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1C1C1A]/40" />
                  <input
                    type="search"
                    value={orderQuery}
                    onChange={(e) => {
                      setOrderQuery(e.target.value);
                      setOrderPage(1);
                    }}
                    placeholder="Search order ID, name, phone..."
                    className="h-10 w-full rounded-[10px] border border-[#1C1C1A]/12 bg-white pl-9 pr-3 text-xs focus:border-[#16326F] focus:outline-none"
                  />
                </label>

                <select
                  value={orderEventFilter}
                  onChange={(e) => {
                    setOrderEventFilter(e.target.value);
                    setOrderPage(1);
                  }}
                  className="h-10 rounded-[10px] border border-[#1C1C1A]/12 bg-white px-3 text-xs font-medium"
                >
                  <option value="all">All events</option>
                  {events.map((evt) => (
                    <option key={evt.id} value={evt.id}>
                      {evt.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#1C1C1A]/[0.08] bg-white shadow-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#1C1C1A]/[0.06] bg-[#FAFAF7] font-semibold text-[#1C1C1A]/55">
                        <th className="px-6 py-3.5">Order ID</th>
                        <th className="px-4 py-3.5">Customer</th>
                        <th className="px-4 py-3.5">Event & Passes</th>
                        <th className="px-4 py-3.5 text-right">Total</th>
                        <th className="px-6 py-3.5 text-right">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C1C1A]/[0.05]">
                      {pagedOrders.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-[#1C1C1A]/50">
                            No orders match your filter.
                          </td>
                        </tr>
                      ) : (
                        pagedOrders.map((o) => (
                          <tr
                            key={o.id}
                            onClick={() => setSelectedOrder(o)}
                            className="cursor-pointer hover:bg-[#FAFAF7]"
                          >
                            <td className="px-6 py-4 font-mono font-semibold text-[#1C1C1A]">
                              {o.id}
                            </td>
                            <td className="px-4 py-4">
                              <div className="font-semibold text-[#1C1C1A]">{o.customerName}</div>
                              <div className="font-mono text-[11px] text-[#1C1C1A]/55">{o.phone}</div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="font-medium text-[#1C1C1A]">{o.eventTitle}</div>
                              <div className="text-[#1C1C1A]/55">{o.ticketSummary}</div>
                            </td>
                            <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums">
                              {fmtMoney(o.total)}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <StatusBadge label="Paid" tone="green" />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={safeOrderPage}
                  totalPages={orderTotalPages}
                  totalItems={filteredOrders.length}
                  onChange={setOrderPage}
                />
              </div>
            </div>
          )}

          {/* CUSTOMERS (Search + Tier Filter + Sort + Pagination) */}
          {section === 'customers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1C1C1A]/40" />
                  <input
                    type="search"
                    value={customerQuery}
                    onChange={(e) => {
                      setCustomerQuery(e.target.value);
                      setCustomerPage(1);
                    }}
                    placeholder="Search customer name, phone, city..."
                    className="h-10 w-full rounded-[10px] border border-[#1C1C1A]/12 bg-white pl-9 pr-3 text-xs focus:border-[#16326F] focus:outline-none"
                  />
                </label>

                <select
                  value={customerTierFilter}
                  onChange={(e) => {
                    setCustomerTierFilter(e.target.value as 'all' | 'VIP' | 'Active');
                    setCustomerPage(1);
                  }}
                  className="h-10 rounded-[10px] border border-[#1C1C1A]/12 bg-white px-3 text-xs font-medium"
                >
                  <option value="all">All tiers</option>
                  <option value="VIP">VIP only</option>
                  <option value="Active">Active only</option>
                </select>

                <select
                  value={customerSort}
                  onChange={(e) => setCustomerSort(e.target.value as 'spend' | 'orders' | 'name')}
                  className="h-10 rounded-[10px] border border-[#1C1C1A]/12 bg-white px-3 text-xs font-medium"
                >
                  <option value="spend">Sort: Highest spend</option>
                  <option value="orders">Sort: Most orders</option>
                  <option value="name">Sort: Name A–Z</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#1C1C1A]/[0.08] bg-white shadow-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[740px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#1C1C1A]/[0.06] bg-[#FAFAF7] font-semibold text-[#1C1C1A]/55">
                        <th className="px-6 py-3.5">Customer</th>
                        <th className="px-4 py-3.5">Phone</th>
                        <th className="px-4 py-3.5 text-right">Orders</th>
                        <th className="px-4 py-3.5 text-right">Total spend</th>
                        <th className="px-6 py-3.5 text-right">Tier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C1C1A]/[0.05]">
                      {pagedCustomers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-[#1C1C1A]/50">
                            No customers match your filter.
                          </td>
                        </tr>
                      ) : (
                        pagedCustomers.map((c) => (
                          <tr
                            key={c.id}
                            onClick={() => setSelectedCustomer(c)}
                            className="cursor-pointer hover:bg-[#FAFAF7]"
                          >
                            <td className="px-6 py-4">
                              <div className="font-semibold text-[#1C1C1A]">{c.name}</div>
                              <div className="text-[#1C1C1A]/55">
                                {c.email} {c.city ? `· ${c.city}` : ''}
                              </div>
                            </td>
                            <td className="px-4 py-4 font-mono tabular-nums text-[#1C1C1A]/75">
                              {c.phone}
                            </td>
                            <td className="px-4 py-4 text-right font-mono tabular-nums">
                              {c.ordersCount}
                            </td>
                            <td className="px-4 py-4 text-right font-mono font-semibold tabular-nums">
                              {fmtMoney(c.totalSpend)}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <StatusBadge
                                label={c.status}
                                tone={c.status === 'VIP' ? 'blue' : 'green'}
                              />
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  page={safeCustomerPage}
                  totalPages={customerTotalPages}
                  totalItems={filteredCustomers.length}
                  onChange={setCustomerPage}
                />
              </div>
            </div>
          )}

          {/* REDESIGNED CHECK-INS */}
          {section === 'checkins' && (
            <CheckInsView events={events} totals={totals} />
          )}

          {/* STAFF & GATES (STRICTLY OWNER & DOOR SCANNER) */}
          {section === 'staff' && (
            <StaffManagerView
              staff={staff}
              events={events}
              onSaveStaff={handleSaveStaffMember}
              onDeleteStaff={handleDeleteStaffMember}
            />
          )}

          {/* PROMOTIONS (FULL EDIT / ADD / DELETE) */}
          {section === 'promotions' && (
            <PromotionsManagerView
              promos={promos}
              events={events}
              onSavePromo={onSavePromo}
              onDeletePromo={onDeletePromo}
            />
          )}
        </div>
      </div>

      {/* EVENT DETAILS SLIDE-OVER DRAWER */}
      {inspectEvent && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1C1C1A]/35 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectEventId(null);
          }}
        >
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-6 shadow-2xl space-y-5 animate-fade-in">
            <div className="flex items-start justify-between border-b border-[#1C1C1A]/[0.08] pb-4">
              <div>
                <div className="text-xs font-semibold text-[#16326F]">
                  {inspectEvent.date} · {inspectEvent.city}
                </div>
                <h2 className="mt-1 text-lg font-bold text-[#1C1C1A]">
                  {inspectEvent.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setInspectEventId(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1C1C1A]/12 text-[#1C1C1A]/70 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <EventPoster
              displayWord={inspectEvent.displayWord}
              artistCode={inspectEvent.artistCode}
              theme={inspectEvent.theme}
              coverImageUrl={inspectEvent.coverImageUrl}
              className="aspect-[16/10] w-full rounded-2xl"
            />

            <p className="text-xs leading-relaxed text-[#1C1C1A]/75">
              {inspectEvent.description}
            </p>

            <div className="rounded-xl bg-[#FAFAF7] p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-[#1C1C1A]">{inspectEvent.venue}</div>
              <div className="text-[#1C1C1A]/65">{inspectEvent.address}</div>
              <div className="text-[#1C1C1A]/65 tabular-nums">
                Doors {inspectEvent.doorsTime} · Show {inspectEvent.time} – {inspectEvent.endTime} {inspectEvent.timezone}
              </div>
              {inspectEvent.mapsUrl && (
                <a
                  href={inspectEvent.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 pt-1 font-semibold text-[#16326F] hover:text-[#FE4A2A]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Open in Google Maps</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#FAFAF7] p-3">
                <div className="text-[11px] text-[#1C1C1A]/55">Sold</div>
                <div className="mt-0.5 font-mono text-lg font-bold">{inspectEvent.soldCount}</div>
              </div>
              <div className="rounded-xl bg-[#FAFAF7] p-3">
                <div className="text-[11px] text-[#1C1C1A]/55">Left</div>
                <div className="mt-0.5 font-mono text-lg font-bold">
                  {Math.max(0, inspectEvent.capacity - inspectEvent.soldCount)}
                </div>
              </div>
              <div className="rounded-xl bg-[#FAFAF7] p-3">
                <div className="text-[11px] text-[#1C1C1A]/55">Revenue</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#16326F]">
                  {fmtMoney(eventRevenue(inspectEvent))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold text-[#1C1C1A]">Ticket categories</div>
              {inspectEvent.tiers.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-[#1C1C1A]/[0.08] p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1C1C1A]">{t.name}</span>
                    <span className="font-mono font-bold">{fmtMoney(t.price)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#1C1C1A]/60 tabular-nums">
                    <span>{t.sold} sold · {Math.max(0, t.allocated - t.sold)} left</span>
                    <span>{fmtMoney(t.sold * t.price)} rev</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const evt = inspectEvent;
                  setInspectEventId(null);
                  openEditEvent(evt);
                }}
                className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1C1C1A] text-xs font-semibold text-[#F0EEDF] hover:bg-[#16326F] cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit event</span>
              </button>
              <button
                type="button"
                onClick={() => onSetFeatured(inspectEvent.id)}
                className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer ${
                  inspectEvent.id === featuredEventId
                    ? 'bg-[#FE4A2A] text-[#F0EEDF]'
                    : 'border border-[#1C1C1A]/15 text-[#1C1C1A]'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${inspectEvent.id === featuredEventId ? 'fill-[#F0EEDF]' : ''}`} />
                <span>{inspectEvent.id === featuredEventId ? 'Featured' : 'Feature'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT TIER MODAL (NO SERVICE FEE + REOPEN SOLD OUT HELPER) */}
      {editingTier && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1C1A]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingTier(null);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h2 className="text-base font-bold text-[#1C1C1A]">
              Edit category
            </h2>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Category name</label>
                <input
                  value={editingTier.name}
                  onChange={(e) => setEditingTier({...editingTier, name: e.target.value})}
                  className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Final ticket price (EGP)</label>
                <input
                  type="number"
                  min={0}
                  value={editingTier.price}
                  onChange={(e) =>
                    setEditingTier({...editingTier, price: Number(e.target.value)})
                  }
                  className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 font-mono text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Total capacity (min {Math.max(1, editingTier.sold)} already sold)
                </label>
                <input
                  type="number"
                  min={Math.max(1, editingTier.sold)}
                  value={editingTier.allocated}
                  onChange={(e) =>
                    setEditingTier({...editingTier, allocated: Number(e.target.value)})
                  }
                  className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 font-mono text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Sale status</label>
                <select
                  value={editingTier.status}
                  onChange={(e) =>
                    setEditingTier({...editingTier, status: e.target.value as TierStatus})
                  }
                  className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm font-medium"
                >
                  <option value="Active">Active (Open for sale)</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Paused">Paused (Temporarily hidden)</option>
                  <option value="Sold Out">Sold Out</option>
                </select>
                {editingTier.status === 'Sold Out' && (
                  <p className="mt-1.5 text-[11px] text-[#16326F]">
                    You can reopen sales anytime by switching status back to Active and raising capacity above {editingTier.sold}.
                  </p>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTier(null)}
                className="rounded-lg border border-[#1C1C1A]/15 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateTier(editingTier.eventId, editingTier.tierId, {
                    name: editingTier.name.trim() || 'Category',
                    price: Math.max(0, editingTier.price),
                    allocated: Math.max(Math.max(1, editingTier.sold), editingTier.allocated),
                    status: editingTier.status,
                  });
                  setEditingTier(null);
                }}
                className="rounded-lg bg-[#FE4A2A] px-4 py-2 text-xs font-semibold text-[#F0EEDF] cursor-pointer"
              >
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ORDER DETAIL SLIDE-OVER */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1C1C1A]/35 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-6 shadow-2xl space-y-6">
            <div className="flex items-start justify-between border-b border-[#1C1C1A]/[0.08] pb-4">
              <div>
                <div className="font-mono text-xs font-semibold text-[#16326F]">{selectedOrder.id}</div>
                <h2 className="mt-1 text-lg font-bold text-[#1C1C1A]">{selectedOrder.customerName}</h2>
                <div className="text-xs text-[#1C1C1A]/55">{selectedOrder.date}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1C1C1A]/12 text-[#1C1C1A]/70 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#1C1C1A]/55">Event</span>
                <span className="font-medium text-right">{selectedOrder.eventTitle}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1C1C1A]/55">Passes</span>
                <span className="font-medium">{selectedOrder.ticketSummary}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1C1C1A]/55">Phone</span>
                <span className="font-mono tabular-nums">{selectedOrder.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#1C1C1A]/55">Email</span>
                <span className="text-right">{selectedOrder.email}</span>
              </div>
              <div className="flex justify-between border-t border-[#1C1C1A]/[0.08] pt-3 font-bold tabular-nums">
                <span>Total paid</span>
                <span>{fmtMoney(selectedOrder.total)}</span>
              </div>
            </div>
            <button
              type="button"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#1C1C1A]/15 text-xs font-semibold text-[#1C1C1A] hover:bg-[#FAFAF7] cursor-pointer"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Resend ticket email</span>
            </button>
          </div>
        </div>
      )}

      {/* CUSTOMER DETAIL SLIDE-OVER */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1C1C1A]/35 backdrop-blur-[1px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCustomer(null);
          }}
        >
          <div className="w-full max-w-md bg-white h-full overflow-y-auto p-6 shadow-2xl space-y-6">
            <div className="flex items-start justify-between border-b border-[#1C1C1A]/[0.08] pb-4">
              <div>
                <StatusBadge
                  label={selectedCustomer.status}
                  tone={selectedCustomer.status === 'VIP' ? 'blue' : 'green'}
                />
                <h2 className="mt-2 text-lg font-bold text-[#1C1C1A]">{selectedCustomer.name}</h2>
                <div className="font-mono text-xs text-[#1C1C1A]/65">{selectedCustomer.phone}</div>
                <div className="text-xs text-[#1C1C1A]/55">{selectedCustomer.email}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1C1C1A]/12 text-[#1C1C1A]/70 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-[#FAFAF7] p-3">
                <div className="text-[11px] text-[#1C1C1A]/55">Orders</div>
                <div className="font-mono text-lg font-bold">{selectedCustomer.ordersCount}</div>
              </div>
              <div className="rounded-xl bg-[#FAFAF7] p-3">
                <div className="text-[11px] text-[#1C1C1A]/55">Total Spend</div>
                <div className="font-mono text-sm font-bold text-[#16326F]">
                  {fmtMoney(selectedCustomer.totalSpend)}
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#1C1C1A]">Recent orders</div>
              {MOCK_ORDERS.filter(
                (o) => o.phone === selectedCustomer.phone || o.email === selectedCustomer.email,
              ).map((o) => (
                <div
                  key={o.id}
                  className="rounded-xl border border-[#1C1C1A]/[0.08] p-3 text-xs space-y-0.5"
                >
                  <div className="flex justify-between font-semibold">
                    <span>{o.eventTitle}</span>
                    <span className="font-mono">{fmtMoney(o.total)}</span>
                  </div>
                  <div className="text-[#1C1C1A]/55">
                    {o.id} · {o.ticketSummary}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {wizardOpen && (
        <CreateEventWizard
          initialEvent={editingEvent}
          isInitiallyFeatured={editingEvent ? editingEvent.id === featuredEventId : false}
          onClose={() => {
            setWizardOpen(false);
            setEditingEvent(null);
          }}
          onSaveEvent={onSaveEvent}
        />
      )}
    </div>
  );
}
