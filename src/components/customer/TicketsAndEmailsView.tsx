import {useMemo, useState, type FormEvent} from 'react';
import {
  Ban,
  Check,
  ChevronDown,
  Copy,
  Download,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  Printer,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type {MockDigitalTicket} from '../../types';
import {MOCK_ORDERS, MOCK_TICKETS, fmtMoney} from '../../data/mockData';
import {KuungaWordmark} from '../BrandMark';
import {QrCodeDisplay} from '../QrCodeDisplay';
import {EventPoster} from '../EventPoster';

type WalletTab = 'passes' | 'orders' | 'emails';
type LookupMode = 'account' | 'code';
type EmailTemplateId = 'delivery' | 'confirmation' | 'failure' | 'refund' | 'change';

function BoardingPassCard({ticket}: {ticket: MockDigitalTicket}) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(ticket.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="overflow-hidden rounded-[22px] border border-[#1C1C1A]/[0.09] bg-white shadow-card">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_270px] items-stretch">
        {/* Left Details */}
        <div className="flex flex-col justify-between">
          <div className="relative overflow-hidden bg-[#1C1C1A] px-6 py-5 text-[#F0EEDF]">
            <EventPoster
              displayWord={ticket.displayWord}
              artistCode={ticket.artistCode}
              theme={ticket.theme}
              variant="banner"
              className="absolute inset-0 opacity-65"
            />
            <div className="relative z-10 flex items-center justify-between gap-3">
              <KuungaWordmark className="h-4 w-auto" color="#F0EEDF" />
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold backdrop-blur-sm ${
                  ticket.status === 'Valid'
                    ? 'bg-[#15803D]/85 text-white'
                    : ticket.status === 'Used'
                      ? 'bg-[#1C1C1A]/80 text-[#B1BFE2]'
                      : 'bg-[#B91C1C]/85 text-white'
                }`}
              >
                {ticket.status === 'Valid' ? (
                  <ShieldCheck className="h-3 w-3" />
                ) : (
                  <Ban className="h-3 w-3" />
                )}
                <span>{ticket.status === 'Valid' ? 'Valid · Ready' : ticket.status}</span>
              </span>
            </div>

            <div className="relative z-10 mt-6">
              <div className="text-xs font-medium text-[#B1BFE2]">
                {ticket.artist} · {ticket.category}
              </div>
              <h3 className="mt-1 text-2xl font-bold tracking-[-0.02em]">
                {ticket.eventTitle}
              </h3>
            </div>
          </div>

          <div className="p-6 space-y-5">
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#1C1C1A]/50">Guest</dt>
                <dd className="mt-0.5 font-semibold text-[#1C1C1A]">{ticket.holderName}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#1C1C1A]/50">Date & Time</dt>
                <dd className="mt-0.5 font-medium text-[#1C1C1A] tabular-nums">
                  {ticket.dateLabel} · {ticket.timeLabel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#1C1C1A]/50">Venue</dt>
                <dd className="mt-0.5 font-medium text-[#1C1C1A]">
                  {ticket.venue}, {ticket.city}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16326F] cursor-pointer"
            >
              <span>Entry instructions & details</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
              />
            </button>

            {expanded && (
              <div className="rounded-xl bg-[#FAFAF7] p-4 text-xs text-[#1C1C1A]/75 leading-relaxed space-y-1.5">
                <p>{ticket.entryNote}</p>
                {ticket.checkedInAt && (
                  <p className="font-medium text-[#1C1C1A]">
                    Checked in at {ticket.checkedInAt} via {ticket.gate}.
                  </p>
                )}
                <p className="font-mono text-[#1C1C1A]/55">
                  Order ref: {ticket.orderId} · Phone: {ticket.holderPhone}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-t border-[#1C1C1A]/[0.07] pt-4">
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1C1C1A] px-3.5 text-xs font-semibold text-[#F0EEDF] hover:bg-[#16326F] transition-colors cursor-pointer"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Add to Wallet</span>
              </button>
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#1C1C1A]/15 bg-white px-3.5 text-xs font-semibold text-[#1C1C1A] hover:bg-[#FAFAF7] transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#1C1C1A]/15 bg-white px-3.5 text-xs font-semibold text-[#1C1C1A] hover:bg-[#FAFAF7] transition-colors cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Boarding-Pass Perforation QR Stub + Copyable Manual Code */}
        <div className="relative flex flex-col items-center justify-center gap-3 border-t md:border-t-0 md:border-l border-dashed border-[#1C1C1A]/20 bg-[#FAFAF7] p-6">
          <span
            aria-hidden="true"
            className="hidden md:block absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#FAFAF7] border border-[#1C1C1A]/[0.09]"
          />
          <span
            aria-hidden="true"
            className="hidden md:block absolute -left-3 -bottom-3 h-6 w-6 rounded-full bg-[#FAFAF7] border border-[#1C1C1A]/[0.09]"
          />

          <div className="relative rounded-2xl border border-[#1C1C1A]/10 bg-[#F0EEDF] p-2.5">
            <QrCodeDisplay
              value={ticket.qrPayload}
              size={156}
              label={`QR code for ${ticket.code}`}
              className={ticket.status === 'Used' ? 'opacity-25 grayscale' : ''}
            />
            {ticket.status === 'Used' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="rounded-lg bg-[#1C1C1A] px-3 py-1 font-mono text-[11px] font-semibold text-[#F0EEDF]">
                  SCANNED
                </span>
              </div>
            )}
          </div>

          <div className="w-full text-center space-y-1.5">
            <button
              type="button"
              onClick={handleCopyCode}
              className="mx-auto inline-flex items-center gap-1.5 rounded-lg border border-[#1C1C1A]/12 bg-white px-3 py-1.5 font-mono text-xs font-bold tracking-wider text-[#1C1C1A] hover:border-[#16326F] cursor-pointer"
              title="Copy manual ticket code"
            >
              <span>{ticket.code}</span>
              {copied ? (
                <Check className="h-3 w-3 text-[#15803D]" />
              ) : (
                <Copy className="h-3 w-3 text-[#1C1C1A]/45" />
              )}
            </button>
            <div className="text-[11px] text-[#1C1C1A]/50">
              Show QR or give this code at the gate
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

const EMAIL_META: Record<
  EmailTemplateId,
  {subject: string; tag: string; heading: string; body: string; cta: string; accent: string}
> = {
  delivery: {
    subject: 'Your KUUNGA tickets for SHAKER Live are ready',
    tag: 'Ticket Delivery',
    heading: 'You’re in. Here are your passes.',
    body: 'Present your single-use QR code or printed ticket code at North Gate when doors open at 19:30 EET. Keep your screen brightness high for fast scanning.',
    cta: 'View Digital Tickets',
    accent: '#16326F',
  },
  confirmation: {
    subject: 'Order confirmed — #ORD-849210',
    tag: 'Order Confirmation',
    heading: 'Thanks for your order, Mariam.',
    body: 'We’ve confirmed your purchase of 2 × VIP Mezzanine passes for SHAKER Live: Cairo Warehouse. Your total paid was EGP 3,300.',
    cta: 'Review Order Receipt',
    accent: '#15803D',
  },
  failure: {
    subject: 'Action needed: Payment not completed',
    tag: 'Payment Failure',
    heading: 'We couldn’t confirm your payment.',
    body: 'Your bank declined the authorization for KORA Sunset by the Lagoon. No charge was taken. Retry within 15 minutes to keep your seats.',
    cta: 'Retry Payment',
    accent: '#B91C1C',
  },
  refund: {
    subject: 'Refund processed — #ORD-849015',
    tag: 'Refund Confirmation',
    heading: 'Your refund is on the way.',
    body: 'We’ve refunded EGP 2,400 for PULSE Alexandria back to your original card. Associated QR codes have been permanently revoked.',
    cta: 'View Refund Details',
    accent: '#1C1C1A',
  },
  change: {
    subject: 'Schedule update: Doors open 30 minutes earlier',
    tag: 'Event Update',
    heading: 'Updated door times for SHAKER Live.',
    body: 'Doors at Cairo Jazz Club 610 now open at 19:00 EET to keep entry smooth. Your existing QR passes remain valid with no action required.',
    cta: 'See Updated Schedule',
    accent: '#FE4A2A',
  },
};

function normalizePhone(v: string) {
  return v.replace(/\D/g, '');
}

export function TicketsAndEmailsView({initialTab = 'passes'}: {initialTab?: WalletTab}) {
  const [tab, setTab] = useState<WalletTab>(initialTab);
  const [emailId, setEmailId] = useState<EmailTemplateId>('delivery');
  const [lookupMode, setLookupMode] = useState<LookupMode>('account');

  // Lookup / Sign-in fields
  const [phoneInput, setPhoneInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [session, setSession] = useState<{
    mode: LookupMode;
    label: string;
    phone?: string;
    email?: string;
    code?: string;
  } | null>(null);

  const activeEmail = EMAIL_META[emailId];

  const matchedTickets = useMemo(() => {
    if (!session) return [];
    if (session.mode === 'code' && session.code) {
      return MOCK_TICKETS.filter((t) => t.code.toUpperCase() === session.code!.toUpperCase());
    }
    const targetPhone = normalizePhone(session.phone || '');
    const targetEmail = (session.email || '').trim().toLowerCase();
    return MOCK_TICKETS.filter((t) => {
      const phoneMatches = targetPhone && normalizePhone(t.holderPhone) === targetPhone;
      const emailMatches = targetEmail && t.holderEmail.toLowerCase() === targetEmail;
      return phoneMatches || emailMatches;
    });
  }, [session]);

  const matchedOrders = useMemo(() => {
    if (!session) return [];
    if (session.mode === 'code') {
      const orderIds = new Set(matchedTickets.map((t) => t.orderId));
      return MOCK_ORDERS.filter((o) => orderIds.has(o.id));
    }
    const targetPhone = normalizePhone(session.phone || '');
    const targetEmail = (session.email || '').trim().toLowerCase();
    return MOCK_ORDERS.filter(
      (o) =>
        (targetPhone && normalizePhone(o.phone) === targetPhone) ||
        (targetEmail && o.email.toLowerCase() === targetEmail),
    );
  }, [session, matchedTickets]);

  const handleLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);

    if (lookupMode === 'account') {
      if (!phoneInput.trim() || !emailInput.trim()) {
        setLookupError('Please enter both your phone number and email address.');
        return;
      }
      const pNorm = normalizePhone(phoneInput);
      const eNorm = emailInput.trim().toLowerCase();
      const found = MOCK_TICKETS.some(
        (t) => normalizePhone(t.holderPhone) === pNorm || t.holderEmail.toLowerCase() === eNorm,
      );
      if (!found) {
        setLookupError('No tickets found for that phone and email. Try the sample details below.');
        return;
      }
      setSession({
        mode: 'account',
        label: phoneInput.trim(),
        phone: phoneInput.trim(),
        email: emailInput.trim(),
      });
    } else {
      const code = codeInput.trim().toUpperCase();
      if (!code) {
        setLookupError('Please enter your ticket code.');
        return;
      }
      const found = MOCK_TICKETS.some((t) => t.code.toUpperCase() === code);
      if (!found) {
        setLookupError(`No ticket found matching "${code}". Check the code printed below your QR.`);
        return;
      }
      setSession({
        mode: 'code',
        label: code,
        code,
      });
    }
  };

  const quickFillAccount = () => {
    setLookupMode('account');
    setPhoneInput('+20 100 412 8891');
    setEmailInput('mariam.hassan@email.com');
    setLookupError(null);
    setSession({
      mode: 'account',
      label: '+20 100 412 8891',
      phone: '+20 100 412 8891',
      email: 'mariam.hassan@email.com',
    });
  };

  const quickFillCode = (code: string) => {
    setLookupMode('code');
    setCodeInput(code);
    setLookupError(null);
    setSession({mode: 'code', label: code, code});
  };

  const showLookupGate = (tab === 'passes' || tab === 'orders') && !session;

  return (
    <section className="mx-auto max-w-[1060px] px-4 sm:px-6 lg:px-8 py-10 pb-20 animate-fade-in">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold tracking-[-0.03em] text-[#1C1C1A]">
            {tab === 'passes'
              ? 'My tickets'
              : tab === 'orders'
                ? 'Order history'
                : 'Email templates'}
          </h1>
          <p className="mt-1 text-sm text-[#1C1C1A]/60">
            {tab === 'passes'
              ? 'Find your single-use QR passes using your phone & email, or search by ticket code.'
              : tab === 'orders'
                ? 'Receipts and booking history linked to your phone number.'
                : 'Branded transactional email designs for the complete ticketing lifecycle.'}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#1C1C1A]/[0.09] bg-[#F0EEDF]/70 p-1">
          {(
            [
              {id: 'passes', label: 'My Passes'},
              {id: 'orders', label: 'Orders'},
              {id: 'emails', label: 'Email Designs'},
            ] as {id: WalletTab; label: string}[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                tab === t.id
                  ? 'bg-white text-[#1C1C1A] shadow-sm'
                  : 'text-[#1C1C1A]/65 hover:text-[#1C1C1A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Signed-in Session Strip */}
      {session && tab !== 'emails' && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1C1C1A]/[0.08] bg-white px-5 py-3.5 shadow-card text-xs">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#15803D]" />
            <span>
              Showing results for{' '}
              <span className="font-mono font-semibold text-[#1C1C1A]">{session.label}</span>
              {session.email ? <span className="text-[#1C1C1A]/55"> · {session.email}</span> : null}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSession(null);
              setLookupError(null);
            }}
            className="inline-flex items-center gap-1.5 font-semibold text-[#16326F] hover:text-[#FE4A2A] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Search another ticket</span>
          </button>
        </div>
      )}

      {/* LOOKUP / SIGN-IN GATE */}
      {showLookupGate && (
        <div className="mx-auto max-w-lg rounded-[24px] border border-[#1C1C1A]/[0.09] bg-white p-7 sm:p-9 shadow-card space-y-6">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F0EEDF]/80 p-1">
            <button
              type="button"
              onClick={() => {
                setLookupMode('account');
                setLookupError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                lookupMode === 'account'
                  ? 'bg-white text-[#1C1C1A] shadow-sm'
                  : 'text-[#1C1C1A]/65 hover:text-[#1C1C1A]'
              }`}
            >
              <Phone className="h-3.5 w-3.5" />
              <span>Phone & Email</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLookupMode('code');
                setLookupError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                lookupMode === 'code'
                  ? 'bg-white text-[#1C1C1A] shadow-sm'
                  : 'text-[#1C1C1A]/65 hover:text-[#1C1C1A]'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Ticket Code</span>
            </button>
          </div>

          <form onSubmit={handleLookupSubmit} className="space-y-4">
            {lookupMode === 'account' ? (
              <>
                <div>
                  <label htmlFor="lk-phone" className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                    Phone number <span className="text-[#FE4A2A]">*</span>
                  </label>
                  <input
                    id="lk-phone"
                    type="tel"
                    required
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="+20 100 412 8891"
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm tabular-nums focus:border-[#16326F] focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#1C1C1A]/50">
                    Your phone number is the permanent ID linked to your orders.
                  </p>
                </div>
                <div>
                  <label htmlFor="lk-email" className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                    Email address <span className="text-[#FE4A2A]">*</span>
                  </label>
                  <input
                    id="lk-email"
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="you@email.com"
                    className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 text-sm focus:border-[#16326F] focus:bg-white focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="lk-code" className="block text-xs font-semibold text-[#1C1C1A] mb-1.5">
                  Ticket code <span className="text-[#FE4A2A]">*</span>
                </label>
                <input
                  id="lk-code"
                  type="text"
                  required
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="KNG-7F3A-9D2B"
                  className="h-11 w-full rounded-[10px] border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3.5 font-mono text-sm uppercase tracking-wider focus:border-[#16326F] focus:bg-white focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#1C1C1A]/50">
                  Enter the exact code printed beneath your QR pass or inside your email receipt.
                </p>
              </div>
            )}

            {lookupError && (
              <div className="rounded-xl border border-[#B91C1C]/20 bg-[#B91C1C]/[0.04] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
                {lookupError}
              </div>
            )}

            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1C1C1A] px-5 text-sm font-semibold text-[#F0EEDF] hover:bg-[#FE4A2A] transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>{lookupMode === 'account' ? 'Access my tickets' : 'Find ticket'}</span>
            </button>
          </form>

          {/* Design Prototype Quick Demo Shortcuts */}
          <div className="border-t border-[#1C1C1A]/[0.08] pt-4 space-y-2.5">
            <div className="text-[11px] font-medium text-[#1C1C1A]/50">
              Demo preview shortcuts
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={quickFillAccount}
                className="rounded-lg border border-[#1C1C1A]/12 bg-[#FAFAF7] px-3 py-1.5 text-xs font-medium text-[#16326F] hover:border-[#16326F] cursor-pointer"
              >
                Mariam Hassan (+20 100 412 8891)
              </button>
              <button
                type="button"
                onClick={() => quickFillCode('KNG-7F3A-9D2B')}
                className="rounded-lg border border-[#1C1C1A]/12 bg-[#FAFAF7] px-3 py-1.5 font-mono text-xs text-[#16326F] hover:border-[#16326F] cursor-pointer"
              >
                KNG-7F3A-9D2B
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PASSES */}
      {tab === 'passes' && session && (
        <div className="space-y-6">
          {matchedTickets.map((tk) => (
            <BoardingPassCard key={tk.id} ticket={tk} />
          ))}
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && session && (
        <div className="overflow-x-auto rounded-2xl border border-[#1C1C1A]/[0.09] bg-white shadow-card">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#1C1C1A]/[0.08] bg-[#FAFAF7] text-xs font-semibold text-[#1C1C1A]/60">
                <th className="px-5 py-3.5">Order ID</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Tickets</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5 text-right">Total</th>
                <th className="px-5 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1A]/[0.06]">
              {matchedOrders.map((o) => (
                <tr key={o.id} className="hover:bg-[#FAFAF7]/70">
                  <td className="px-5 py-4 font-mono text-xs font-semibold text-[#1C1C1A]">
                    {o.id}
                  </td>
                  <td className="px-4 py-4 font-medium text-[#1C1C1A]">{o.eventTitle}</td>
                  <td className="px-4 py-4 text-xs text-[#1C1C1A]/70">{o.ticketSummary}</td>
                  <td className="px-4 py-4 text-xs text-[#1C1C1A]/60 tabular-nums">{o.date}</td>
                  <td className="px-4 py-4 text-right font-mono text-xs font-semibold tabular-nums">
                    {fmtMoney(o.total)}
                  </td>
                  <td className="px-5 py-4 text-right text-xs font-semibold">
                    <span className="text-[#15803D]">Paid</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* EMAIL DESIGNS (Kept intact!) */}
      {tab === 'emails' && (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 items-start">
          <aside className="rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-2 shadow-card space-y-1">
            {(Object.keys(EMAIL_META) as EmailTemplateId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setEmailId(id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  emailId === id
                    ? 'bg-[#1C1C1A] text-[#F0EEDF]'
                    : 'text-[#1C1C1A]/70 hover:bg-[#FAFAF7] hover:text-[#1C1C1A]'
                }`}
              >
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span>{EMAIL_META[id].tag}</span>
              </button>
            ))}
          </aside>

          <div className="overflow-hidden rounded-[22px] border border-[#1C1C1A]/[0.09] bg-[#F0EEDF] p-5 sm:p-8 shadow-card">
            <div className="mb-4 text-xs text-[#1C1C1A]/60 space-y-0.5">
              <div>
                <span className="font-semibold text-[#1C1C1A]">From:</span> KUUNGA Ticketing &lt;tickets@kuunga.live&gt;
              </div>
              <div>
                <span className="font-semibold text-[#1C1C1A]">Subject:</span> {activeEmail.subject}
              </div>
            </div>

            <div className="mx-auto max-w-lg overflow-hidden rounded-2xl bg-white shadow-card">
              <div
                className="flex items-center justify-between px-7 py-5 text-[#F0EEDF]"
                style={{backgroundColor: activeEmail.accent}}
              >
                <KuungaWordmark className="h-4 w-auto" color="#F0EEDF" />
                <span className="text-[11px] font-medium opacity-85">{activeEmail.tag}</span>
              </div>

              <div className="p-7 space-y-5">
                <h3 className="text-2xl font-bold tracking-[-0.02em] text-[#1C1C1A]">
                  {activeEmail.heading}
                </h3>
                <p className="text-sm leading-relaxed text-[#1C1C1A]/75">
                  {activeEmail.body}
                </p>

                {emailId === 'delivery' && (
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-[#1C1C1A]/[0.08] bg-[#FAFAF7] p-4">
                    <div className="text-xs space-y-1">
                      <div className="font-bold text-[#1C1C1A]">SHAKER Live: Cairo Warehouse</div>
                      <div className="text-[#1C1C1A]/65">Sat, Jan 23 · 21:00 EET</div>
                      <div className="text-[#1C1C1A]/65">Cairo Jazz Club 610</div>
                      <div className="font-mono font-semibold text-[#16326F] pt-1">KNG-7F3A-9D2B</div>
                    </div>
                    <QrCodeDisplay
                      value="KNG-VERIFY-V1-EMAIL-PREVIEW"
                      size={88}
                      className="rounded-lg border border-[#1C1C1A]/10"
                    />
                  </div>
                )}

                <button
                  type="button"
                  className="inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold text-[#F0EEDF]"
                  style={{backgroundColor: activeEmail.accent}}
                >
                  {activeEmail.cta}
                </button>

                <div className="border-t border-[#1C1C1A]/[0.08] pt-4 text-[11px] text-[#1C1C1A]/50">
                  Tickets are always safely available in My Tickets using your phone number or ticket code. Support: support@kuunga.live
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
