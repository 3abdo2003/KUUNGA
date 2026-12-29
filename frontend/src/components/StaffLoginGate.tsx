import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { KuungaEmblem } from './BrandMark';
import { AuthAPI, TOKEN_KEY, USER_KEY, getApiError } from '../services/api';

interface StaffLoginGateProps {
  portal: 'admin' | 'guard';
  title: string;
  subtitle: string;
  dark?: boolean;
  onAuthenticated: (user: { id?: string; _id?: string; name: string; email: string; role: string }, assignments?: unknown[]) => void;
}

export function StaffLoginGate({
  portal,
  title,
  subtitle,
  dark = false,
  onAuthenticated,
}: StaffLoginGateProps) {
  const [email, setEmail] = useState(
    portal === 'admin' ? 'tarek@kuunga.eg' : 'ziad@kuunga.eg'
  );
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await AuthAPI.login(email.trim(), password, portal);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      onAuthenticated(data.user, data.assignments || []);
    } catch (err) {
      setError(getApiError(err, 'Invalid credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-4 ${
        dark ? 'bg-[#1C1C1A] text-[#F0EEDF]' : 'bg-[#FAFAF7] text-[#1C1C1A]'
      }`}
    >
      <div
        className={`w-full max-w-md rounded-[24px] border p-8 shadow-card space-y-6 ${
          dark
            ? 'border-[#F0EEDF]/12 bg-[#141412]'
            : 'border-[#1C1C1A]/[0.09] bg-white'
        }`}
      >
        <div className="flex items-center gap-3">
          <KuungaEmblem
            className="h-7 w-7"
            color={dark ? '#FE4A2A' : '#16326F'}
          />
          <div>
            <h1 className="text-lg font-bold tracking-tight">{title}</h1>
            <p
              className={`text-xs ${
                dark ? 'text-[#F0EEDF]/60' : 'text-[#1C1C1A]/60'
              }`}
            >
              {subtitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`h-11 w-full rounded-[10px] border px-3.5 text-sm focus:outline-none ${
                dark
                  ? 'border-[#F0EEDF]/20 bg-white/[0.06] text-[#F0EEDF] focus:border-[#FE4A2A]'
                  : 'border-[#1C1C1A]/15 bg-[#FAFAF7] text-[#1C1C1A] focus:border-[#16326F] focus:bg-white'
              }`}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className={`h-11 w-full rounded-[10px] border px-3.5 text-sm focus:outline-none ${
                dark
                  ? 'border-[#F0EEDF]/20 bg-white/[0.06] text-[#F0EEDF] focus:border-[#FE4A2A]'
                  : 'border-[#1C1C1A]/15 bg-[#FAFAF7] text-[#1C1C1A] focus:border-[#16326F] focus:bg-white'
              }`}
            />
          </div>

          {error && (
            <div className="rounded-xl border border-[#B91C1C]/30 bg-[#B91C1C]/10 px-3.5 py-2.5 text-xs font-medium text-[#F87171]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FE4A2A] px-5 text-sm font-semibold text-[#F0EEDF] hover:bg-[#e53e20] disabled:opacity-50 cursor-pointer"
          >
            <Lock className="h-4 w-4" />
            <span>{loading ? 'Signing in...' : 'Sign in securely'}</span>
          </button>
        </form>

        <div
          className={`rounded-xl p-3 text-[11px] leading-relaxed ${
            dark
              ? 'bg-white/[0.04] text-[#F0EEDF]/60'
              : 'bg-[#FAFAF7] text-[#1C1C1A]/60'
          }`}
        >
          Seeded {portal === 'admin' ? 'Admin' : 'Guard'} account:{' '}
          <span className="font-mono">
            {portal === 'admin' ? 'tarek@kuunga.eg' : 'ziad@kuunga.eg'}
          </span>{' '}
          /{' '}
          <span className="font-mono">
            {portal === 'admin' ? 'Admin@KUUNGA2027!' : 'Guard@KUUNGA2027!'}
          </span>
        </div>
      </div>
    </div>
  );
}
