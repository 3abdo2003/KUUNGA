import {useState, type FormEvent} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Camera,
  CheckCircle2,
  Flashlight,
  Keyboard,
  RefreshCw,
  ShieldAlert,
  SwitchCamera,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {MOCK_SCAN_LOG, MOCK_TICKETS} from '../../data/mockData';
import {KuungaEmblem} from '../BrandMark';
import type {MockDigitalTicket} from '../../types';

type ScannerScreen =
  | 'home'
  | 'manual'
  | 'camera'
  | 'valid'
  | 'invalid'
  | 'already_used'
  | 'cancelled'
  | 'offline';

const SCREEN_TABS: {id: ScannerScreen; label: string}[] = [
  {id: 'home', label: 'Scanner Home'},
  {id: 'manual', label: 'Manual Entry'},
  {id: 'camera', label: 'Camera View'},
  {id: 'valid', label: 'Valid'},
  {id: 'already_used', label: 'Already Used'},
  {id: 'invalid', label: 'Invalid'},
  {id: 'cancelled', label: 'Refunded'},
  {id: 'offline', label: 'Offline'},
];

export function ScannerShowcaseView() {
  const [screen, setScreen] = useState<ScannerScreen>('home');
  const [flashOn, setFlashOn] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [checkedTicket, setCheckedTicket] = useState<MockDigitalTicket | null>(MOCK_TICKETS[0]);
  const [lastAttemptCode, setLastAttemptCode] = useState('KNG-7F3A-9D2B');
  const [checkedVia, setCheckedVia] = useState<'QR Scan' | 'Manual Code'>('Manual Code');

  const verifyCode = (raw: string, via: 'QR Scan' | 'Manual Code' = 'Manual Code') => {
    const code = raw.trim().toUpperCase();
    if (!code) return;
    setLastAttemptCode(code);
    setCheckedVia(via);

    if (code === 'KNG-REFUND-99') {
      setCheckedTicket(null);
      setScreen('cancelled');
      return;
    }

    const match = MOCK_TICKETS.find((t) => t.code.toUpperCase() === code);
    if (!match) {
      setCheckedTicket(null);
      setScreen('invalid');
      return;
    }

    setCheckedTicket(match);
    if (match.status === 'Used') {
      setScreen('already_used');
    } else if (match.status === 'Cancelled') {
      setScreen('cancelled');
    } else {
      setScreen('valid');
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    verifyCode(manualCode, 'Manual Code');
  };

  return (
    <section className="min-h-screen bg-[#1C1C1A] text-[#F0EEDF] py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1200px] space-y-8 animate-fade-in">
        {/* Standalone Scanner Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5 text-xs font-semibold tracking-[0.1em] uppercase text-[#FE4A2A]">
              <KuungaEmblem className="h-4 w-4" color="#FE4A2A" />
              <span>KUUNGA Door Scanner · Standalone App</span>
            </div>
            <h1 className="mt-2 text-[30px] sm:text-[34px] font-bold tracking-[-0.03em]">
              QR & manual code verification
            </h1>
            <p className="mt-1.5 text-sm text-[#F0EEDF]/65 max-w-xl">
              Scan the guest’s QR pass or enter the printed ticket code manually when cameras or dim screens slow the line down.
            </p>
          </div>
        </div>

        {/* Interactive State Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-[#F0EEDF]/12 bg-white/[0.04] p-1.5">
          {SCREEN_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setScreen(t.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                screen === t.id
                  ? 'bg-[#FE4A2A] text-[#F0EEDF]'
                  : 'text-[#F0EEDF]/70 hover:bg-white/[0.08] hover:text-[#F0EEDF]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[410px_1fr] gap-8 items-start">
          {/* Mobile Phone Frame */}
          <div className="mx-auto w-full max-w-[390px] overflow-hidden rounded-[38px] border-[6px] border-[#2C2C29] bg-[#141412] shadow-2xl">
            {/* Status Bar */}
            <div className="flex items-center justify-between px-6 pt-3.5 pb-2 text-[11px] font-semibold text-[#F0EEDF]/80">
              <span className="tabular-nums">20:44</span>
              <div className="flex items-center gap-1.5">
                {screen === 'offline' ? (
                  <>
                    <WifiOff className="h-3.5 w-3.5 text-[#FE4A2A]" />
                    <span className="text-[#FE4A2A]">Offline</span>
                  </>
                ) : (
                  <>
                    <Wifi className="h-3.5 w-3.5 text-[#4ADE80]" />
                    <span>Online</span>
                  </>
                )}
              </div>
            </div>

            <div className="min-h-[610px] flex flex-col">
              {/* 1. SCANNER HOME */}
              {screen === 'home' && (
                <div className="flex flex-1 flex-col justify-between p-5 space-y-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <KuungaEmblem className="h-6 w-6" color="#F0EEDF" />
                      <span className="rounded-lg bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-[#B1BFE2]">
                        Ziad El-Masry · North Gate
                      </span>
                    </div>

                    <div className="rounded-2xl border border-[#F0EEDF]/10 bg-white/[0.04] p-4">
                      <div className="text-[11px] font-medium text-[#F0EEDF]/55">Current Event</div>
                      <div className="mt-1 text-lg font-bold text-[#F0EEDF]">
                        SHAKER Live: Cairo
                      </div>
                      <div className="text-xs text-[#F0EEDF]/65 tabular-nums">
                        Sat, Jan 23 · Doors 19:30 EET
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-[#F0EEDF]/10 bg-white/[0.04] p-4">
                        <div className="text-[11px] text-[#F0EEDF]/55">Checked in</div>
                        <div className="mt-1 font-mono text-2xl font-bold text-[#4ADE80] tabular-nums">
                          342
                        </div>
                      </div>
                      <div className="rounded-2xl border border-[#F0EEDF]/10 bg-white/[0.04] p-4">
                        <div className="text-[11px] text-[#F0EEDF]/55">Remaining</div>
                        <div className="mt-1 font-mono text-2xl font-bold text-[#F0EEDF] tabular-nums">
                          170
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#F0EEDF]/65">Recent checks</div>
                      {MOCK_SCAN_LOG.slice(0, 3).map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded-xl border border-[#F0EEDF]/[0.07] bg-white/[0.03] px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <div className="font-mono font-semibold text-[#F0EEDF]">{s.ticketCode}</div>
                            <div className="text-[#F0EEDF]/55">{s.attendee} · {s.method}</div>
                          </div>
                          <span
                            className={`font-semibold ${
                              s.state === 'valid'
                                ? 'text-[#4ADE80]'
                                : s.state === 'already_used'
                                  ? 'text-[#FBBF24]'
                                  : 'text-[#F87171]'
                            }`}
                          >
                            {s.state === 'valid' ? 'Valid' : s.state === 'already_used' ? 'Used' : 'Denied'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Primary Action: Manual Code Entry + Secondary Camera Scan */}
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setScreen('manual')}
                      className="flex h-13 w-full items-center justify-center gap-2.5 rounded-2xl bg-[#FE4A2A] text-sm font-bold text-[#F0EEDF] transition-transform active:scale-[0.98] cursor-pointer"
                    >
                      <Keyboard className="h-5 w-5" />
                      <span>Enter Manual Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen('camera')}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[#F0EEDF]/15 bg-white/[0.05] text-xs font-semibold text-[#F0EEDF] hover:bg-white/[0.1] cursor-pointer"
                    >
                      <Camera className="h-4 w-4" />
                      <span>Open QR Camera</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 2. MANUAL CODE ENTRY SCREEN */}
              {screen === 'manual' && (
                <div className="flex flex-1 flex-col justify-between p-5 space-y-5">
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setScreen('home')}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#F0EEDF] cursor-pointer"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back</span>
                      </button>
                      <span className="text-[11px] font-medium text-[#F0EEDF]/65">North Gate</span>
                    </div>

                    <div className="space-y-1.5">
                      <h2 className="text-xl font-bold text-[#F0EEDF]">Enter ticket code</h2>
                      <p className="text-xs text-[#F0EEDF]/60 leading-relaxed">
                        Type the code printed underneath the customer’s QR pass (for example KNG-7F3A-9D2B).
                      </p>
                    </div>

                    <form onSubmit={handleManualSubmit} className="space-y-3">
                      <input
                        type="text"
                        autoFocus
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                        placeholder="KNG-XXXX-XXXX"
                        className="h-14 w-full rounded-2xl border border-[#F0EEDF]/20 bg-white/[0.06] px-4 text-center font-mono text-lg font-bold tracking-[0.12em] uppercase text-[#F0EEDF] placeholder:text-[#F0EEDF]/30 focus:border-[#FE4A2A] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!manualCode.trim()}
                        className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#FE4A2A] text-sm font-bold text-[#F0EEDF] disabled:opacity-40 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Verify Ticket Code</span>
                      </button>
                    </form>

                    {/* Quick Test Codes */}
                    <div className="space-y-2 pt-2">
                      <div className="text-[11px] font-medium text-[#F0EEDF]/50">
                        Quick test codes
                      </div>
                      <div className="space-y-1.5">
                        {[
                          {code: 'KNG-7F3A-9D2B', tag: 'Valid · VIP', tone: 'text-[#4ADE80]'},
                          {code: 'KNG-1W9Z-6H4R', tag: 'Already Used', tone: 'text-[#FBBF24]'},
                          {code: 'KNG-FAKE-001X', tag: 'Invalid', tone: 'text-[#F87171]'},
                          {code: 'KNG-REFUND-99', tag: 'Refunded', tone: 'text-[#F87171]'},
                        ].map((sample) => (
                          <button
                            key={sample.code}
                            type="button"
                            onClick={() => {
                              setManualCode(sample.code);
                              verifyCode(sample.code, 'Manual Code');
                            }}
                            className="flex w-full items-center justify-between rounded-xl border border-[#F0EEDF]/10 bg-white/[0.03] px-3.5 py-2.5 text-xs hover:bg-white/[0.08] cursor-pointer"
                          >
                            <span className="font-mono font-semibold text-[#F0EEDF]">{sample.code}</span>
                            <span className={`font-semibold ${sample.tone}`}>{sample.tag}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setScreen('camera')}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#F0EEDF]/15 bg-white/[0.04] text-xs font-semibold text-[#F0EEDF] cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Switch to QR Camera</span>
                  </button>
                </div>
              )}

              {/* 3. CAMERA VIEWFINDER */}
              {screen === 'camera' && (
                <div className="relative flex flex-1 flex-col justify-between bg-[#0B0B0A] p-5">
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setScreen('home')}
                      className="rounded-lg bg-white/10 px-3 py-1.5 font-semibold text-[#F0EEDF] cursor-pointer"
                    >
                      Back
                    </button>
                    <span className="font-medium text-[#F0EEDF]/75">North Gate · VIP</span>
                    <button
                      type="button"
                      onClick={() => setFlashOn((v) => !v)}
                      aria-label="Toggle flashlight"
                      className={`rounded-lg p-2 cursor-pointer ${
                        flashOn ? 'bg-[#F0EEDF] text-[#1C1C1A]' : 'bg-white/10 text-[#F0EEDF]'
                      }`}
                    >
                      <Flashlight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="my-auto flex flex-col items-center gap-5">
                    <div className="relative h-52 w-52">
                      <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-xl border-l-4 border-t-4 border-[#FE4A2A]" />
                      <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-xl border-r-4 border-t-4 border-[#FE4A2A]" />
                      <span className="absolute left-0 bottom-0 h-8 w-8 rounded-bl-xl border-l-4 border-b-4 border-[#FE4A2A]" />
                      <span className="absolute right-0 bottom-0 h-8 w-8 rounded-br-xl border-r-4 border-b-4 border-[#FE4A2A]" />
                      <div className="animate-scan-beam mx-2 h-0.5 bg-[#FE4A2A] shadow-[0_0_12px_#FE4A2A]" />
                    </div>
                    <p className="text-center text-xs text-[#F0EEDF]/70 max-w-[220px]">
                      Center the customer’s QR code inside the frame. Entry is verified automatically.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setScreen('manual')}
                      className="flex h-11 items-center justify-center gap-2 rounded-xl bg-white/10 text-xs font-semibold text-[#F0EEDF] cursor-pointer"
                    >
                      <Keyboard className="h-4 w-4" />
                      <span>Manual code</span>
                    </button>
                    <button
                      type="button"
                      className="flex h-11 items-center justify-center gap-2 rounded-xl bg-white/10 text-xs font-semibold text-[#F0EEDF] cursor-pointer"
                    >
                      <SwitchCamera className="h-4 w-4" />
                      <span>Switch lens</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 4. VALID */}
              {screen === 'valid' && (
                <div className="flex flex-1 flex-col justify-between bg-[#15803D] p-6 text-white">
                  <div className="text-xs font-semibold opacity-85">
                    North Gate · {checkedVia}
                  </div>
                  <div className="my-auto text-center space-y-4">
                    <CheckCircle2 className="mx-auto h-20 w-20" />
                    <div>
                      <h2 className="text-3xl font-extrabold tracking-tight">VALID</h2>
                      <div className="mt-1 text-base font-bold opacity-95">
                        ENTRY APPROVED
                      </div>
                    </div>
                    <div className="rounded-2xl bg-black/20 p-4 text-left text-xs space-y-2">
                      <div className="flex justify-between">
                        <span className="opacity-75">Guest</span>
                        <span className="font-bold">{checkedTicket?.holderName || 'Mariam Hassan'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-75">Category</span>
                        <span className="font-semibold">{checkedTicket?.category || 'VIP Mezzanine'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-75">Event</span>
                        <span className="font-semibold">{checkedTicket?.eventTitle || 'SHAKER Live'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-75">Code</span>
                        <span className="font-mono">{checkedTicket?.code || lastAttemptCode}</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setManualCode('');
                        setScreen('manual');
                      }}
                      className="h-12 w-full rounded-xl bg-white text-sm font-bold text-[#15803D] cursor-pointer"
                    >
                      Verify next ticket
                    </button>
                  </div>
                </div>
              )}

              {/* 5. ALREADY USED */}
              {screen === 'already_used' && (
                <div className="flex flex-1 flex-col justify-between bg-[#B45309] p-6 text-white">
                  <div className="text-xs font-semibold opacity-90">Duplicate Attempt Blocked</div>
                  <div className="my-auto text-center space-y-4">
                    <ShieldAlert className="mx-auto h-20 w-20" />
                    <div>
                      <h2 className="text-3xl font-extrabold tracking-tight">ALREADY USED</h2>
                      <div className="mt-1 text-base font-bold opacity-95">
                        ENTRY DENIED
                      </div>
                    </div>
                    <div className="rounded-2xl bg-black/20 p-4 text-left text-xs space-y-2">
                      <div className="flex justify-between">
                        <span className="opacity-75">First scanned</span>
                        <span className="font-bold tabular-nums">
                          {checkedTicket?.checkedInAt || '20:41:12'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-75">Original gate</span>
                        <span className="font-semibold">{checkedTicket?.gate || 'North Gate (VIP)'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-75">Staff member</span>
                        <span className="font-semibold">Ziad El-Masry</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-75">Code</span>
                        <span className="font-mono">{checkedTicket?.code || lastAttemptCode}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setManualCode('');
                      setScreen('manual');
                    }}
                    className="h-12 w-full rounded-xl bg-white text-sm font-bold text-[#B45309] cursor-pointer"
                  >
                    Enter another code
                  </button>
                </div>
              )}

              {/* 6. INVALID */}
              {screen === 'invalid' && (
                <div className="flex flex-1 flex-col justify-between bg-[#B91C1C] p-6 text-white">
                  <div className="text-xs font-semibold opacity-90">Verification Failed</div>
                  <div className="my-auto text-center space-y-4">
                    <XCircle className="mx-auto h-20 w-20" />
                    <div>
                      <h2 className="text-3xl font-extrabold tracking-tight">INVALID</h2>
                      <div className="mt-1 text-base font-bold opacity-95">
                        ENTRY DENIED
                      </div>
                    </div>
                    <div className="rounded-xl bg-black/20 py-2 px-4 font-mono text-xs inline-block">
                      {lastAttemptCode}
                    </div>
                    <p className="text-xs leading-relaxed opacity-90 px-2">
                      This code could not be verified against the KUUNGA ticket ledger. Do not admit this guest.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setManualCode('');
                      setScreen('manual');
                    }}
                    className="h-12 w-full rounded-xl bg-white text-sm font-bold text-[#B91C1C] cursor-pointer"
                  >
                    Try another code
                  </button>
                </div>
              )}

              {/* 7. CANCELLED / REFUNDED */}
              {screen === 'cancelled' && (
                <div className="flex flex-1 flex-col justify-between bg-[#7F1D1D] p-6 text-white">
                  <div className="text-xs font-semibold opacity-90">Token Revoked</div>
                  <div className="my-auto text-center space-y-4">
                    <Ban className="mx-auto h-20 w-20" />
                    <div>
                      <h2 className="text-2xl font-extrabold tracking-tight">TICKET REFUNDED</h2>
                      <div className="mt-1 text-sm font-bold opacity-90">
                        ENTRY DENIED
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed opacity-85 px-2">
                      Code <span className="font-mono font-bold">{lastAttemptCode}</span> was refunded and permanently invalidated.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setManualCode('');
                      setScreen('manual');
                    }}
                    className="h-12 w-full rounded-xl bg-white text-sm font-bold text-[#7F1D1D] cursor-pointer"
                  >
                    Return to manual entry
                  </button>
                </div>
              )}

              {/* 8. OFFLINE */}
              {screen === 'offline' && (
                <div className="flex flex-1 flex-col justify-between bg-[#27272A] p-6 text-[#F0EEDF]">
                  <div className="text-xs font-semibold text-[#FBBF24]">Connection Lost</div>
                  <div className="my-auto text-center space-y-4">
                    <AlertTriangle className="mx-auto h-20 w-20 text-[#FBBF24]" />
                    <div>
                      <h2 className="text-2xl font-extrabold tracking-tight">UNABLE TO VERIFY</h2>
                      <div className="mt-1 text-sm font-medium text-[#F0EEDF]/75">
                        Do not admit on local match alone
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed text-[#F0EEDF]/70 px-2">
                      No internet connection to confirm atomic single-use status. Reconnect to venue Wi-Fi or contact the Owner.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScreen('home')}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F0EEDF] text-sm font-bold text-[#1C1C1A] cursor-pointer"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Retry connection</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Gate Activity & Design Notes */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-[#F0EEDF]/10 bg-white/[0.04] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#F0EEDF]">
                Validation workflow
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#F0EEDF]/75 leading-relaxed">
                <li className="rounded-xl border border-[#F0EEDF]/[0.08] bg-white/[0.02] p-4">
                  <div className="font-semibold text-[#F0EEDF] mb-1">Manual code first-class</div>
                  Every QR pass includes a readable code (like KNG-7F3A-9D2B) so door scanners can verify guests instantly by typing.
                </li>
                <li className="rounded-xl border border-[#F0EEDF]/[0.08] bg-white/[0.02] p-4">
                  <div className="font-semibold text-[#F0EEDF] mb-1">Never color alone</div>
                  Every result pairs distinct color, bold status typography, and an unmistakable icon.
                </li>
                <li className="rounded-xl border border-[#F0EEDF]/[0.08] bg-white/[0.02] p-4">
                  <div className="font-semibold text-[#F0EEDF] mb-1">Duplicate transparency</div>
                  Shows the exact original check-in time, gate, and staff member when blocking reuse.
                </li>
                <li className="rounded-xl border border-[#F0EEDF]/[0.08] bg-white/[0.02] p-4">
                  <div className="font-semibold text-[#F0EEDF] mb-1">Standalone role</div>
                  Accessible directly at <span className="font-mono text-[#FE4A2A]">/scanner</span> with zero customer or admin clutter.
                </li>
              </ul>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#F0EEDF]/10 bg-white/[0.04]">
              <div className="flex items-center justify-between border-b border-[#F0EEDF]/10 px-6 py-4">
                <h2 className="text-sm font-bold text-[#F0EEDF]">Recent gate activity</h2>
                <span className="font-mono text-xs text-[#F0EEDF]/50">North & South Gates</span>
              </div>
              <div className="divide-y divide-[#F0EEDF]/[0.08]">
                {MOCK_SCAN_LOG.map((entry) => (
                  <div key={entry.id} className="flex items-start justify-between gap-4 px-6 py-4 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-mono font-semibold text-[#F0EEDF]">
                        {entry.ticketCode}{' '}
                        <span className="font-sans font-normal text-[#F0EEDF]/55">
                          · {entry.attendee} · {entry.method}
                        </span>
                      </div>
                      <div className="text-[#F0EEDF]/65">{entry.detail}</div>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <div
                        className={`font-semibold ${
                          entry.state === 'valid'
                            ? 'text-[#4ADE80]'
                            : entry.state === 'already_used'
                              ? 'text-[#FBBF24]'
                              : 'text-[#F87171]'
                        }`}
                      >
                        {entry.state === 'valid'
                          ? 'Approved'
                          : entry.state === 'already_used'
                            ? 'Already used'
                            : entry.state === 'cancelled'
                              ? 'Refunded'
                              : 'Invalid'}
                      </div>
                      <div className="font-mono text-[11px] text-[#F0EEDF]/45 tabular-nums">
                        {entry.timestamp}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
