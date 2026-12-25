import {useEffect, useState} from 'react';
import {Menu, ShoppingCart, X} from 'lucide-react';
import type {
  AppExperience,
  CartSelection,
  ConcertEvent,
  CustomerScreen,
  MockPromoCode,
  TierStatus,
} from './types';
import {MOCK_EVENTS, MOCK_PROMOS} from './data/mockData';
import {KuungaEmblem, KuungaWordmark} from './components/BrandMark';
import {CustomerHomeView} from './components/customer/CustomerHomeView';
import {DiscoverView} from './components/customer/DiscoverView';
import {EventDetailView} from './components/customer/EventDetailView';
import {CheckoutView} from './components/customer/CheckoutView';
import {TicketsAndEmailsView} from './components/customer/TicketsAndEmailsView';
import {AdminDashboardView} from './components/admin/AdminDashboardView';
import {ScannerShowcaseView} from './components/scanner/ScannerShowcaseView';

function parseRouteFromLocation(): {experience: AppExperience; screen: CustomerScreen} {
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const hash = window.location.hash.toLowerCase().replace(/^#/, '').replace(/\/+$/, '');
  const target = hash && hash.startsWith('/') ? hash : path;

  if (target === '/admin' || target.startsWith('/admin/')) {
    return {experience: 'admin', screen: 'home'};
  }
  if (target === '/scanner' || target.startsWith('/scanner/') || target === '/gate') {
    return {experience: 'scanner', screen: 'home'};
  }
  if (target === '/events' || target === '/all-events') {
    return {experience: 'customer', screen: 'discover'};
  }
  if (target === '/cart' || target === '/checkout') {
    return {experience: 'customer', screen: 'checkout'};
  }
  if (target === '/my-tickets' || target === '/tickets') {
    return {experience: 'customer', screen: 'tickets'};
  }
  if (target === '/emails') {
    return {experience: 'customer', screen: 'emails'};
  }
  return {experience: 'customer', screen: 'home'};
}

function routePathFor(screen: CustomerScreen): string {
  switch (screen) {
    case 'discover':
      return '/events';
    case 'checkout':
      return '/cart';
    case 'tickets':
      return '/my-tickets';
    case 'emails':
      return '/emails';
    case 'event-detail':
      return '/event';
    default:
      return '/';
  }
}

const DEFAULT_CART: CartSelection = {
  eventId: MOCK_EVENTS[0].id,
  items: [
    {
      tierId: MOCK_EVENTS[0].tiers[1].id,
      name: MOCK_EVENTS[0].tiers[1].name,
      price: MOCK_EVENTS[0].tiers[1].price,
      quantity: 2,
    },
  ],
};

export default function App() {
  const initialRoute = parseRouteFromLocation();

  const [events, setEvents] = useState<ConcertEvent[]>(MOCK_EVENTS);
  const [promos, setPromos] = useState<MockPromoCode[]>(MOCK_PROMOS);
  const [featuredEventId, setFeaturedEventId] = useState<string>(MOCK_EVENTS[0].id);
  const [experience, setExperience] = useState<AppExperience>(initialRoute.experience);
  const [customerScreen, setCustomerScreen] = useState<CustomerScreen>(initialRoute.screen);
  const [selectedEventId, setSelectedEventId] = useState<string>(MOCK_EVENTS[0].id);
  const [cart, setCart] = useState<CartSelection>(DEFAULT_CART);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync with browser Back / Forward and direct URL changes
  useEffect(() => {
    const onPopOrHash = () => {
      const next = parseRouteFromLocation();
      setExperience(next.experience);
      setCustomerScreen(next.screen);
    };
    window.addEventListener('popstate', onPopOrHash);
    window.addEventListener('hashchange', onPopOrHash);
    return () => {
      window.removeEventListener('popstate', onPopOrHash);
      window.removeEventListener('hashchange', onPopOrHash);
    };
  }, []);

  const selectedEvent = events.find((e) => e.id === selectedEventId) || events[0];
  const cartEvent = events.find((e) => e.id === cart.eventId) || events[0];
  const cartCount = cart.items.reduce((s, i) => s + i.quantity, 0);

  const navigateCustomer = (screen: CustomerScreen) => {
    setExperience('customer');
    setCustomerScreen(screen);
    setMobileMenuOpen(false);
    const nextPath = routePathFor(screen);
    if (window.location.pathname !== nextPath || window.location.hash) {
      window.history.pushState({}, '', nextPath);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openEvent = (evt: ConcertEvent) => {
    setSelectedEventId(evt.id);
    navigateCustomer('event-detail');
  };

  const handleAddToCart = (selection: CartSelection) => {
    setCart((prev) => {
      if (prev.eventId !== selection.eventId) {
        return selection;
      }
      const merged = new Map(prev.items.map((i) => [i.tierId, {...i}]));
      for (const incoming of selection.items) {
        const existing = merged.get(incoming.tierId);
        if (existing) {
          existing.quantity = Math.min(6, existing.quantity + incoming.quantity);
        } else {
          merged.set(incoming.tierId, {...incoming});
        }
      }
      return {eventId: selection.eventId, items: Array.from(merged.values())};
    });
  };

  const handleSaveEvent = (savedEvent: ConcertEvent, setAsFeatured: boolean) => {
    setEvents((prev) => {
      const exists = prev.some((e) => e.id === savedEvent.id);
      return exists
        ? prev.map((e) => (e.id === savedEvent.id ? savedEvent : e))
        : [savedEvent, ...prev];
    });
    if (setAsFeatured) {
      setFeaturedEventId(savedEvent.id);
    }
  };

  const handleUpdateTier = (
    eventId: string,
    tierId: string,
    patch: {price: number; allocated: number; status: TierStatus; name: string},
  ) => {
    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id !== eventId) return evt;
        const tiers = evt.tiers.map((t) =>
          t.id === tierId
            ? {
                ...t,
                name: patch.name,
                price: patch.price,
                allocated: Math.max(t.sold, patch.allocated),
                status: patch.status,
              }
            : t,
        );
        const capacity = tiers.reduce((s, t) => s + t.allocated, 0);
        const soldCount = tiers.reduce((s, t) => s + t.sold, 0);
        const startingPrice = Math.min(...tiers.map((t) => t.price));
        return {...evt, tiers, capacity, soldCount, startingPrice};
      }),
    );
  };

  const handleAddTier = (eventId: string) => {
    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id !== eventId) return evt;
        const newTier = {
          id: `t-${Date.now()}`,
          name: 'New Category',
          price: 1000,
          description: `Standard access pass for ${evt.title}.`,
          perks: ['Single-use QR pass'],
          allocated: 50,
          sold: 0,
          reserved: 0,
          limitPerOrder: 6,
          windowLabel: 'On sale now',
          status: 'Active' as TierStatus,
        };
        const tiers = [...evt.tiers, newTier];
        return {
          ...evt,
          tiers,
          capacity: tiers.reduce((s, t) => s + t.allocated, 0),
          startingPrice: Math.min(...tiers.map((t) => t.price)),
        };
      }),
    );
  };

  const handleSavePromo = (promo: MockPromoCode) => {
    setPromos((prev) => {
      const exists = prev.some((p) => p.id === promo.id);
      return exists ? prev.map((p) => (p.id === promo.id ? promo : p)) : [promo, ...prev];
    });
  };

  const handleDeletePromo = (id: string) => {
    setPromos((prev) => prev.filter((p) => p.id !== id));
  };

  /* ==================== SEPARATED PORTAL: ADMIN (/admin) ==================== */
  if (experience === 'admin') {
    return (
      <AdminDashboardView
        events={events}
        promos={promos}
        featuredEventId={featuredEventId}
        onSetFeatured={setFeaturedEventId}
        onSaveEvent={handleSaveEvent}
        onUpdateTier={handleUpdateTier}
        onAddTier={handleAddTier}
        onSavePromo={handleSavePromo}
        onDeletePromo={handleDeletePromo}
      />
    );
  }

  /* ==================== SEPARATED PORTAL: GATE SCANNER (/scanner) ==================== */
  if (experience === 'scanner') {
    return <ScannerShowcaseView />;
  }

  /* ==================== CUSTOMER SITE (/) ==================== */
  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAF7] text-[#1C1C1A]">
      {/* Clean Customer-Only Header with Dynamic Cart Icon */}
      <header className="sticky top-0 z-40 border-b border-[#1C1C1A]/[0.08] bg-white/90 text-[#1C1C1A] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => navigateCustomer('home')}
            className="flex items-center whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="KUUNGA Home"
          >
            <KuungaWordmark className="h-[18px] w-auto" color="#1C1C1A" />
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-[13px] font-medium"
          >
            <button
              type="button"
              onClick={() => navigateCustomer('discover')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                customerScreen === 'discover' || customerScreen === 'event-detail'
                  ? 'text-[#16326F] font-semibold'
                  : 'text-[#1C1C1A]/65 hover:text-[#1C1C1A]'
              }`}
            >
              All Events
            </button>
            <button
              type="button"
              onClick={() => navigateCustomer('tickets')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                customerScreen === 'tickets' || customerScreen === 'emails'
                  ? 'text-[#16326F] font-semibold'
                  : 'text-[#1C1C1A]/65 hover:text-[#1C1C1A]'
              }`}
            >
              My Tickets
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Dynamic Cart Icon with Live Ticket Count Badge */}
            <button
              type="button"
              onClick={() => navigateCustomer('checkout')}
              aria-label={`Shopping cart with ${cartCount} tickets`}
              className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                customerScreen === 'checkout'
                  ? 'border-[#16326F] bg-[#16326F] text-[#F0EEDF]'
                  : 'border-[#1C1C1A]/12 bg-[#FAFAF7] text-[#1C1C1A] hover:bg-[#1C1C1A] hover:text-[#F0EEDF]'
              }`}
            >
              <ShoppingCart className="h-[18px] w-[18px]" />
              {cartCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FE4A2A] px-1 font-mono text-[10px] font-bold text-[#F0EEDF] shadow-sm tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1C1C1A]/12 text-[#1C1C1A]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#1C1C1A]/[0.08] bg-white px-4 py-3 space-y-1">
            {[
              {label: 'Homepage', action: () => navigateCustomer('home')},
              {label: 'All Events', action: () => navigateCustomer('discover')},
              {label: 'My Tickets', action: () => navigateCustomer('tickets')},
              {label: `Cart (${cartCount})`, action: () => navigateCustomer('checkout')},
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#1C1C1A] hover:bg-[#FAFAF7]"
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">
        {customerScreen === 'home' && (
          <CustomerHomeView
            events={events}
            featuredEventId={featuredEventId}
            onOpenEvent={openEvent}
          />
        )}

        {customerScreen === 'discover' && (
          <DiscoverView events={events} onOpenEvent={openEvent} />
        )}

        {customerScreen === 'event-detail' && (
          <EventDetailView
            event={selectedEvent}
            onBack={() => navigateCustomer('discover')}
            onAddToCart={handleAddToCart}
            onProceedToCheckout={(selection) => {
              setCart(selection);
              navigateCustomer('checkout');
            }}
          />
        )}

        {customerScreen === 'checkout' && (
          <CheckoutView
            event={cartEvent}
            cart={cart}
            promos={promos}
            onUpdateCart={setCart}
            onBackToEvent={() => openEvent(cartEvent)}
            onViewTickets={() => navigateCustomer('tickets')}
          />
        )}

        {(customerScreen === 'tickets' || customerScreen === 'emails') && (
          <TicketsAndEmailsView
            initialTab={customerScreen === 'emails' ? 'emails' : 'passes'}
          />
        )}
      </main>

      <footer className="border-t border-[#1C1C1A]/[0.08] bg-[#F0EEDF] text-[#1C1C1A]/65">
        <div className="mx-auto flex flex-col sm:flex-row max-w-[1280px] items-start sm:items-center justify-between gap-6 px-4 sm:px-6 lg:px-8 py-9">
          <div className="flex items-center gap-3.5">
            <KuungaEmblem className="h-6 w-6 shrink-0" color="#1C1C1A" />
            <div className="text-xs">
              <div className="font-semibold text-[#1C1C1A]">KUUNGA Egypt</div>
              <div>The Pulse of Next · Concert Ticketing</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
            <button type="button" onClick={() => navigateCustomer('discover')} className="hover:underline cursor-pointer">
              All Events
            </button>
            <button type="button" onClick={() => navigateCustomer('tickets')} className="hover:underline cursor-pointer">
              My Tickets
            </button>
            <button type="button" onClick={() => navigateCustomer('checkout')} className="hover:underline cursor-pointer">
              Cart
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
