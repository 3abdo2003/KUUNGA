import {useMemo, useState} from 'react';
import {
  CheckCircle2,
  Edit3,
  KeyRound,
  Plus,
  QrCode,
  ShieldAlert,
  Trash2,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ConcertEvent,
  MockPromoCode,
  MockStaffMember,
  StaffRole,
} from '../../types';
import {MOCK_SCAN_LOG} from '../../data/mockData';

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

/* ==================== REDESIGNED CHECK-INS ==================== */
function RadialRing({pct, color}: {pct: number; color: string}) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const dash = c - (Math.min(100, Math.max(0, pct)) / 100) * c;
  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 60 60">
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke="rgba(28,28,26,0.08)"
          strokeWidth="5"
        />
        <circle
          cx="30"
          cy="30"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={dash}
        />
      </svg>
      <span className="absolute font-mono text-xs font-bold text-[#1C1C1A] tabular-nums">
        {pct}%
      </span>
    </div>
  );
}

export function CheckInsView({
  events,
  totals,
}: {
  events: ConcertEvent[];
  totals: {checkedIn: number; notArrived: number};
}) {
  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [scanFilter, setScanFilter] = useState<'all' | 'valid' | 'already_used' | 'invalid'>('all');

  const blockedCount = useMemo(
    () => MOCK_SCAN_LOG.filter((s) => s.state !== 'valid').length,
    [],
  );

  const filteredScans = useMemo(() => {
    return MOCK_SCAN_LOG.filter((s) => {
      if (selectedEventId !== 'all' && s.eventId !== selectedEventId) return false;
      if (scanFilter !== 'all' && s.state !== scanFilter) return false;
      return true;
    });
  }, [selectedEventId, scanFilter]);

  return (
    <div className="space-y-6">
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex items-center gap-4 rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-5 shadow-card">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#15803D]/10 text-[#15803D]">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-[#1C1C1A]/55">Checked In</div>
            <div className="font-mono text-2xl font-bold text-[#1C1C1A] tabular-nums">
              {totals.checkedIn.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-5 shadow-card">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#16326F]/10 text-[#16326F]">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-[#1C1C1A]/55">Waiting to Enter</div>
            <div className="font-mono text-2xl font-bold text-[#1C1C1A] tabular-nums">
              {totals.notArrived.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-[#1C1C1A]/[0.08] bg-white p-5 shadow-card">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FE4A2A]/10 text-[#FE4A2A]">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-[#1C1C1A]/55">Blocked Attempts</div>
            <div className="font-mono text-2xl font-bold text-[#FE4A2A] tabular-nums">
              {blockedCount}
            </div>
          </div>
        </div>
      </div>

      {/* Concert Attendance Cards (Circular Radial Rings — clickable filter) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#1C1C1A]">Attendance by concert</h2>
            <p className="text-xs text-[#1C1C1A]/55">
              Select a concert card to filter the live gate log below.
            </p>
          </div>
          {selectedEventId !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedEventId('all')}
              className="text-xs font-semibold text-[#16326F] hover:underline cursor-pointer"
            >
              Show all concerts
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {events.map((evt) => {
            const pct = evt.soldCount > 0 ? Math.round((evt.checkedInCount / evt.soldCount) * 100) : 0;
            const waiting = Math.max(0, evt.soldCount - evt.checkedInCount);
            const active = selectedEventId === evt.id;
            return (
              <button
                key={evt.id}
                type="button"
                onClick={() => setSelectedEventId(active ? 'all' : evt.id)}
                className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#16326F] bg-[#16326F]/[0.03] shadow-sm'
                    : 'border-[#1C1C1A]/[0.08] bg-white shadow-card hover:border-[#1C1C1A]/20'
                }`}
              >
                <RadialRing
                  pct={pct}
                  color={pct >= 50 ? '#15803D' : pct > 0 ? '#16326F' : '#B1BFE2'}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="truncate text-sm font-bold text-[#1C1C1A]">{evt.title}</div>
                  <div className="text-[11px] text-[#1C1C1A]/55">{evt.city} · {evt.dayLabel}</div>
                  <div className="flex items-center gap-3 pt-0.5 text-[11px] font-mono tabular-nums">
                    <span className="font-semibold text-[#15803D]">{evt.checkedInCount} in</span>
                    <span className="text-[#1C1C1A]/55">{waiting} left</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Clean Filterable Gate Scan Log */}
      <div className="overflow-hidden rounded-2xl border border-[#1C1C1A]/[0.08] bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1C1C1A]/[0.06] px-6 py-4">
          <div className="text-sm font-bold text-[#1C1C1A]">
            Recent gate activity{' '}
            <span className="ml-1 font-mono text-xs font-medium text-[#1C1C1A]/50">
              ({filteredScans.length})
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[#FAFAF7] p-1 border border-[#1C1C1A]/[0.07]">
            {(
              [
                {id: 'all', label: 'All'},
                {id: 'valid', label: 'Approved'},
                {id: 'already_used', label: 'Already used'},
                {id: 'invalid', label: 'Blocked'},
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setScanFilter(f.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  scanFilter === f.id
                    ? 'bg-white text-[#1C1C1A] shadow-sm'
                    : 'text-[#1C1C1A]/60 hover:text-[#1C1C1A]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#1C1C1A]/[0.06] bg-[#FAFAF7] font-semibold text-[#1C1C1A]/55">
                <th className="px-6 py-3">Time</th>
                <th className="px-4 py-3">Guest / Code</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Gate & Staff</th>
                <th className="px-6 py-3 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1C1A]/[0.05]">
              {filteredScans.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-[#1C1C1A]/50">
                    No gate checks match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredScans.map((s) => (
                  <tr key={s.id} className="hover:bg-[#FAFAF7]/70">
                    <td className="px-6 py-3.5 font-mono tabular-nums text-[#1C1C1A]/65">
                      {s.timestamp}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#1C1C1A]">{s.attendee}</div>
                      <div className="font-mono text-[11px] text-[#1C1C1A]/55">{s.ticketCode}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1C1C1A]/75">
                        {s.method === 'Manual Code' ? (
                          <KeyRound className="h-3 w-3 text-[#16326F]" />
                        ) : (
                          <QrCode className="h-3 w-3 text-[#16326F]" />
                        )}
                        {s.method}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[#1C1C1A]/75">
                      <div>{s.gate}</div>
                      <div className="text-[11px] text-[#1C1C1A]/50">{s.staff}</div>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <StatusBadge
                        label={
                          s.state === 'valid'
                            ? 'Approved'
                            : s.state === 'already_used'
                              ? 'Already used'
                              : 'Blocked'
                        }
                        tone={s.state === 'valid' ? 'green' : s.state === 'already_used' ? 'amber' : 'red'}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ==================== STAFF & GATES (STRICTLY OWNER & DOOR SCANNER) ==================== */
export function StaffManagerView({
  staff,
  events,
  onSaveStaff,
  onDeleteStaff,
}: {
  staff: MockStaffMember[];
  events: ConcertEvent[];
  onSaveStaff: (member: MockStaffMember) => void;
  onDeleteStaff: (id: string) => void;
}) {
  const [modalMember, setModalMember] = useState<MockStaffMember | null>(null);
  const [isNew, setIsNew] = useState(false);

  const openAdd = () => {
    setIsNew(true);
    setModalMember({
      id: `st-${Date.now()}`,
      name: '',
      role: 'Door Scanner',
      email: '',
      phone: '+20 ',
      assignedEvent: events[0]?.title || 'All Events',
      assignedGate: 'Main Gate',
      scansToday: 0,
      status: 'Active',
      lastSeen: 'Just added',
    });
  };

  const openEdit = (m: MockStaffMember) => {
    setIsNew(false);
    setModalMember({...m});
  };

  const quickToggleRole = (m: MockStaffMember) => {
    const nextRole: StaffRole = m.role === 'Owner' ? 'Door Scanner' : 'Owner';
    onSaveStaff({
      ...m,
      role: nextRole,
      assignedEvent: nextRole === 'Owner' ? 'All Events' : m.assignedEvent,
      assignedGate: nextRole === 'Owner' ? 'Full Access' : m.assignedGate === 'Full Access' ? 'Main Gate' : m.assignedGate,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#1C1C1A]/60">
            Two non-customer roles only: <strong className="text-[#1C1C1A]">Owner</strong> (full portal access) and <strong className="text-[#1C1C1A]">Door Scanner</strong> (gate verification only).
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[#16326F] px-3.5 text-xs font-semibold text-[#F0EEDF] hover:bg-[#1C1C1A] cursor-pointer"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Add team member</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#1C1C1A]/[0.08] bg-white shadow-card">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#1C1C1A]/[0.06] bg-[#FAFAF7] font-semibold text-[#1C1C1A]/55">
              <th className="px-6 py-3.5">Team member</th>
              <th className="px-4 py-3.5">Role</th>
              <th className="px-4 py-3.5">Assigned Gate & Event</th>
              <th className="px-4 py-3.5 text-right">Checks</th>
              <th className="px-4 py-3.5 text-center">Status</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C1C1A]/[0.05]">
            {staff.map((st) => (
              <tr key={st.id} className="hover:bg-[#FAFAF7]/70">
                <td className="px-6 py-4">
                  <div className="font-semibold text-[#1C1C1A]">{st.name}</div>
                  <div className="text-[#1C1C1A]/55">{st.email}</div>
                </td>
                <td className="px-4 py-4">
                  <button
                    type="button"
                    onClick={() => quickToggleRole(st)}
                    title="Click to switch role between Owner and Door Scanner"
                    className={`inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      st.role === 'Owner'
                        ? 'bg-[#16326F]/10 text-[#16326F] hover:bg-[#16326F]/20'
                        : 'bg-[#FE4A2A]/10 text-[#FE4A2A] hover:bg-[#FE4A2A]/20'
                    }`}
                  >
                    {st.role}
                  </button>
                </td>
                <td className="px-4 py-4 text-[#1C1C1A]/75">
                  <div>{st.assignedGate}</div>
                  <div className="text-[11px] text-[#1C1C1A]/50">{st.assignedEvent}</div>
                </td>
                <td className="px-4 py-4 text-right font-mono tabular-nums">{st.scansToday}</td>
                <td className="px-4 py-4 text-center">
                  <StatusBadge
                    label={st.status}
                    tone={st.status === 'Active' ? 'green' : st.status === 'On Break' ? 'amber' : 'muted'}
                  />
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(st)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#1C1C1A]/15 px-2.5 py-1 text-[11px] font-semibold text-[#1C1C1A] hover:bg-[#1C1C1A] hover:text-[#F0EEDF] cursor-pointer"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStaff(st.id)}
                      aria-label={`Remove ${st.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#B91C1C]/20 text-[#B91C1C] hover:bg-[#B91C1C]/10 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Staff Modal */}
      {modalMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1C1A]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalMember(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1C1C1A]">
                {isNew ? 'Add team member' : `Edit ${modalMember.name}`}
              </h2>
              <button type="button" onClick={() => setModalMember(null)} className="cursor-pointer">
                <X className="h-4 w-4 text-[#1C1C1A]/60" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Full name</label>
                <input
                  value={modalMember.name}
                  onChange={(e) => setModalMember({...modalMember, name: e.target.value})}
                  placeholder="e.g. Omar Hassan"
                  className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Email</label>
                  <input
                    type="email"
                    value={modalMember.email}
                    onChange={(e) => setModalMember({...modalMember, email: e.target.value})}
                    placeholder="name@kuunga.eg"
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Role</label>
                  <select
                    value={modalMember.role}
                    onChange={(e) =>
                      setModalMember({...modalMember, role: e.target.value as StaffRole})
                    }
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm font-semibold"
                  >
                    <option value="Owner">Owner</option>
                    <option value="Door Scanner">Door Scanner</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Assigned Gate</label>
                  <input
                    value={modalMember.assignedGate}
                    onChange={(e) => setModalMember({...modalMember, assignedGate: e.target.value})}
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Status</label>
                  <select
                    value={modalMember.status}
                    onChange={(e) =>
                      setModalMember({
                        ...modalMember,
                        status: e.target.value as MockStaffMember['status'],
                      })
                    }
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                  >
                    <option value="Active">Active</option>
                    <option value="On Break">On Break</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Assigned Event</label>
                <select
                  value={modalMember.assignedEvent}
                  onChange={(e) => setModalMember({...modalMember, assignedEvent: e.target.value})}
                  className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                >
                  <option value="All Events">All Events</option>
                  {events.map((evt) => (
                    <option key={evt.id} value={evt.title}>
                      {evt.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalMember(null)}
                className="rounded-lg border border-[#1C1C1A]/15 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!modalMember.name.trim() || !modalMember.email.trim()}
                onClick={() => {
                  onSaveStaff({
                    ...modalMember,
                    name: modalMember.name.trim(),
                    email: modalMember.email.trim(),
                  });
                  setModalMember(null);
                }}
                className="rounded-lg bg-[#FE4A2A] px-4 py-2 text-xs font-semibold text-[#F0EEDF] disabled:opacity-40 cursor-pointer"
              >
                {isNew ? 'Add member' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== PROMOTIONS (FULL ADD / EDIT / DELETE) ==================== */
export function PromotionsManagerView({
  promos,
  events,
  onSavePromo,
  onDeletePromo,
}: {
  promos: MockPromoCode[];
  events: ConcertEvent[];
  onSavePromo: (promo: MockPromoCode) => void;
  onDeletePromo: (id: string) => void;
}) {
  const [modalPromo, setModalPromo] = useState<MockPromoCode | null>(null);
  const [isNew, setIsNew] = useState(false);

  const openAdd = () => {
    setIsNew(true);
    setModalPromo({
      id: `pr-${Date.now()}`,
      code: '',
      discountType: 'percent',
      discountValue: 15,
      discountLabel: '15% off',
      uses: 0,
      limit: 100,
      eventScope: 'All Egypt events',
      expires: 'Mar 31, 2027',
      expiresDate: '2027-03-31',
      status: 'Active',
    });
  };

  const openEdit = (p: MockPromoCode) => {
    setIsNew(false);
    setModalPromo({...p});
  };

  const formatExpiry = (iso: string) => {
    const d = new Date(iso + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'});
  };

  const toggleStatus = (p: MockPromoCode) => {
    onSavePromo({
      ...p,
      status: p.status === 'Active' ? 'Expired' : 'Active',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#1C1C1A]/60">
          Create discount codes, update usage limits, change expiry dates, or expire codes instantly.
        </p>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-[#16326F] px-3.5 text-xs font-semibold text-[#F0EEDF] hover:bg-[#1C1C1A] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add promotion</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#1C1C1A]/[0.08] bg-white shadow-card">
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead>
            <tr className="border-b border-[#1C1C1A]/[0.06] bg-[#FAFAF7] font-semibold text-[#1C1C1A]/55">
              <th className="px-6 py-3.5">Code</th>
              <th className="px-4 py-3.5">Discount</th>
              <th className="px-4 py-3.5">Scope</th>
              <th className="px-4 py-3.5 text-right">Uses / Limit</th>
              <th className="px-4 py-3.5">Expires</th>
              <th className="px-4 py-3.5 text-center">Status</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1C1C1A]/[0.05]">
            {promos.map((p) => (
              <tr key={p.id} className="hover:bg-[#FAFAF7]/70">
                <td className="px-6 py-4 font-mono font-bold text-[#1C1C1A]">{p.code}</td>
                <td className="px-4 py-4 font-semibold text-[#16326F]">{p.discountLabel}</td>
                <td className="px-4 py-4 text-[#1C1C1A]/65">{p.eventScope}</td>
                <td className="px-4 py-4 text-right font-mono tabular-nums">
                  {p.uses} / {p.limit}
                </td>
                <td className="px-4 py-4 text-[#1C1C1A]/65 tabular-nums">{p.expires}</td>
                <td className="px-4 py-4 text-center">
                  <button
                    type="button"
                    onClick={() => toggleStatus(p)}
                    title="Click to toggle Active / Expired"
                    className="cursor-pointer"
                  >
                    <StatusBadge
                      label={p.status}
                      tone={p.status === 'Active' ? 'green' : p.status === 'Scheduled' ? 'blue' : 'muted'}
                    />
                  </button>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#1C1C1A]/15 px-2.5 py-1 text-[11px] font-semibold text-[#1C1C1A] hover:bg-[#1C1C1A] hover:text-[#F0EEDF] cursor-pointer"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePromo(p.id)}
                      aria-label={`Remove ${p.code}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#B91C1C]/20 text-[#B91C1C] hover:bg-[#B91C1C]/10 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Promotion Modal */}
      {modalPromo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1C1A]/45 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalPromo(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1C1C1A]">
                {isNew ? 'Add promotion' : `Edit ${modalPromo.code}`}
              </h2>
              <button type="button" onClick={() => setModalPromo(null)} className="cursor-pointer">
                <X className="h-4 w-4 text-[#1C1C1A]/60" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Promo code</label>
                <input
                  value={modalPromo.code}
                  onChange={(e) =>
                    setModalPromo({...modalPromo, code: e.target.value.toUpperCase()})
                  }
                  placeholder="e.g. CAIRO20"
                  className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 font-mono text-sm uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Discount type</label>
                  <select
                    value={modalPromo.discountType}
                    onChange={(e) =>
                      setModalPromo({
                        ...modalPromo,
                        discountType: e.target.value as 'percent' | 'fixed',
                      })
                    }
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed amount (EGP)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Value ({modalPromo.discountType === 'percent' ? '%' : 'EGP'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={modalPromo.discountValue}
                    onChange={(e) =>
                      setModalPromo({
                        ...modalPromo,
                        discountValue: Math.max(1, Number(e.target.value)),
                      })
                    }
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Max uses</label>
                  <input
                    type="number"
                    min={1}
                    value={modalPromo.limit}
                    onChange={(e) =>
                      setModalPromo({
                        ...modalPromo,
                        limit: Math.max(1, Number(e.target.value)),
                      })
                    }
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Expires on</label>
                  <input
                    type="date"
                    value={modalPromo.expiresDate}
                    onChange={(e) =>
                      setModalPromo({...modalPromo, expiresDate: e.target.value})
                    }
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Event scope</label>
                  <select
                    value={modalPromo.eventScope}
                    onChange={(e) =>
                      setModalPromo({...modalPromo, eventScope: e.target.value})
                    }
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                  >
                    <option value="All Egypt events">All Egypt events</option>
                    {events.map((evt) => (
                      <option key={evt.id} value={evt.title}>
                        {evt.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Status</label>
                  <select
                    value={modalPromo.status}
                    onChange={(e) =>
                      setModalPromo({
                        ...modalPromo,
                        status: e.target.value as MockPromoCode['status'],
                      })
                    }
                    className="h-10 w-full rounded-lg border border-[#1C1C1A]/15 bg-[#FAFAF7] px-3 text-sm"
                  >
                    <option value="Active">Active</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalPromo(null)}
                className="rounded-lg border border-[#1C1C1A]/15 px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!modalPromo.code.trim()}
                onClick={() => {
                  const label =
                    modalPromo.discountType === 'percent'
                      ? `${modalPromo.discountValue}% off`
                      : `EGP ${modalPromo.discountValue} off`;
                  onSavePromo({
                    ...modalPromo,
                    code: modalPromo.code.trim().toUpperCase(),
                    discountLabel: label,
                    expires: formatExpiry(modalPromo.expiresDate),
                  });
                  setModalPromo(null);
                }}
                className="rounded-lg bg-[#FE4A2A] px-4 py-2 text-xs font-semibold text-[#F0EEDF] disabled:opacity-40 cursor-pointer"
              >
                {isNew ? 'Create promo' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================== EMPTY ICON EXPORT PLACEHOLDER CLEANUP ==================== */
export {XCircle};
