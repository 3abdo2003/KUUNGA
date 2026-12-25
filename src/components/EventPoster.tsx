import type {PosterTheme} from '../types';
import {KuungaWordmark} from './BrandMark';

interface EventPosterProps {
  displayWord: string;
  artistCode: string;
  editionLabel?: string;
  dateLabel?: string;
  theme: PosterTheme;
  coverImageUrl?: string;
  className?: string;
  variant?: 'hero' | 'card' | 'thumb' | 'banner';
}

const POSTER_THEMES: Record<
  PosterTheme,
  {
    base: string;
    mesh: string;
    ray: string;
    word: string;
    ink: string;
    muted: string;
    arc: string;
  }
> = {
  vermilion: {
    base: 'bg-[#161513]',
    mesh: 'bg-[radial-gradient(ellipse_at_68%_32%,rgba(254,74,42,0.92)_0%,rgba(254,74,42,0.28)_42%,transparent_72%),radial-gradient(circle_at_18%_82%,rgba(22,50,111,0.72)_0%,transparent_55%)]',
    ray: 'rgba(240,238,223,0.12)',
    word: 'text-[#F0EEDF]',
    ink: 'text-[#F0EEDF]',
    muted: 'text-[#F0EEDF]/75',
    arc: '#F0EEDF',
  },
  midnight: {
    base: 'bg-[#0F1E42]',
    mesh: 'bg-[radial-gradient(ellipse_at_35%_28%,rgba(177,191,226,0.62)_0%,rgba(22,50,111,0.85)_44%,transparent_78%),radial-gradient(circle_at_85%_85%,rgba(254,74,42,0.42)_0%,transparent_58%)]',
    ray: 'rgba(177,191,226,0.14)',
    word: 'text-[#F0EEDF]',
    ink: 'text-[#F0EEDF]',
    muted: 'text-[#B1BFE2]',
    arc: '#B1BFE2',
  },
  obsidian: {
    base: 'bg-[#161614]',
    mesh: 'bg-[radial-gradient(ellipse_at_50%_40%,rgba(240,238,223,0.22)_0%,rgba(254,74,42,0.34)_38%,transparent_74%),radial-gradient(circle_at_15%_90%,rgba(22,50,111,0.55)_0%,transparent_58%)]',
    ray: 'rgba(240,238,223,0.09)',
    word: 'text-[#F0EEDF]',
    ink: 'text-[#F0EEDF]',
    muted: 'text-[#F0EEDF]/70',
    arc: '#F0EEDF',
  },
  mist: {
    base: 'bg-[#B1BFE2]',
    mesh: 'bg-[radial-gradient(ellipse_at_72%_24%,rgba(240,238,223,0.85)_0%,rgba(177,191,226,0.2)_52%,transparent_76%),radial-gradient(circle_at_18%_88%,rgba(28,28,26,0.12)_0%,transparent_55%)]',
    ray: 'rgba(28,28,26,0.06)',
    word: 'text-[#1C1C1A]',
    ink: 'text-[#1C1C1A]',
    muted: 'text-[#1C1C1A]/65',
    arc: '#1C1C1A',
  },
  linen: {
    base: 'bg-[#EAE6D3]',
    mesh: 'bg-[radial-gradient(ellipse_at_30%_30%,rgba(255,255,255,0.65)_0%,transparent_60%),radial-gradient(circle_at_85%_82%,rgba(22,50,111,0.14)_0%,transparent_52%)]',
    ray: 'rgba(28,28,26,0.05)',
    word: 'text-[#1C1C1A]',
    ink: 'text-[#1C1C1A]',
    muted: 'text-[#1C1C1A]/65',
    arc: '#1C1C1A',
  },
  aurora: {
    base: 'bg-[#121C35]',
    mesh: 'bg-[radial-gradient(ellipse_at_24%_22%,rgba(254,74,42,0.78)_0%,transparent_52%),radial-gradient(ellipse_at_82%_68%,rgba(177,191,226,0.65)_0%,transparent_55%),radial-gradient(circle_at_50%_90%,rgba(22,50,111,0.88)_0%,transparent_65%)]',
    ray: 'rgba(240,238,223,0.11)',
    word: 'text-[#F0EEDF]',
    ink: 'text-[#F0EEDF]',
    muted: 'text-[#F0EEDF]/80',
    arc: '#F0EEDF',
  },
};

export function EventPoster({
  displayWord,
  artistCode,
  editionLabel,
  dateLabel,
  theme,
  coverImageUrl,
  className = '',
  variant = 'card',
}: EventPosterProps) {
  const s = POSTER_THEMES[theme] || POSTER_THEMES.midnight;

  const isThumb = variant === 'thumb';
  const wordClass =
    variant === 'hero'
      ? 'text-[clamp(6.8rem,15vw,12rem)]'
      : variant === 'banner'
        ? 'text-[clamp(5.5rem,11vw,9.2rem)]'
        : variant === 'thumb'
          ? 'text-[2.6rem]'
          : 'text-[clamp(4.2rem,6.5vw,5.8rem)]';

  const hasImage = Boolean(coverImageUrl);

  return (
    <div className={`relative overflow-hidden select-none ${s.base} ${className}`}>
      {hasImage ? (
        <>
          <img
            src={coverImageUrl}
            alt={displayWord}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C1C1A]/85 via-[#1C1C1A]/40 to-[#1C1C1A]/20" />
        </>
      ) : (
        <>
          <div className={`pointer-events-none absolute inset-0 ${s.mesh}`} />
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage: `linear-gradient(122deg, transparent 0%, transparent 32%, ${s.ray} 32%, ${s.ray} 40%, transparent 40%, transparent 62%, ${s.ray} 62%, ${s.ray} 68%, transparent 68%)`,
            }}
          />
          <div className="pointer-events-none absolute inset-0 poster-grain opacity-35 mix-blend-overlay" />
          <svg
            viewBox="0 0 120 120"
            fill="none"
            className={`pointer-events-none absolute ${
              isThumb ? '-right-5 -bottom-5 h-24 w-24' : '-right-10 -bottom-10 h-60 w-60'
            } opacity-[0.14]`}
            aria-hidden="true"
          >
            <path d="M18 0 V62 C18 86 36 106 60 106 C84 106 102 86 102 62 V0" stroke={s.arc} strokeWidth="3.2" />
            <path d="M32 0 V62 C32 78 44 92 60 92 C76 92 88 78 88 62 V0" stroke={s.arc} strokeWidth="3.2" />
            <path d="M46 0 V62 C46 70 52 78 60 78 C68 78 74 70 74 62 V0" stroke={s.arc} strokeWidth="3.2" />
          </svg>
        </>
      )}

      {(variant === 'hero' || variant === 'banner') && !hasImage && (
        <div
          className={`pointer-events-none absolute inset-0 ${
            theme === 'mist' || theme === 'linen'
              ? 'bg-gradient-to-t from-[#F0EEDF]/55 via-transparent to-transparent'
              : 'bg-gradient-to-t from-[#1C1C1A]/75 via-[#1C1C1A]/15 to-transparent'
          }`}
        />
      )}

      {variant === 'card' && (
        <div className="relative z-10 flex h-full flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <KuungaWordmark
              className="h-3 w-auto"
              color={hasImage || (theme !== 'mist' && theme !== 'linen') ? '#F0EEDF' : '#1C1C1A'}
            />
            {editionLabel && (
              <span
                className={`font-mono text-[10px] font-medium tracking-[0.12em] ${
                  hasImage ? 'text-[#F0EEDF]/85' : s.muted
                }`}
              >
                {editionLabel}
              </span>
            )}
          </div>
          {!hasImage && (
            <div className={`my-auto text-center font-poster whitespace-nowrap drop-shadow-[0_10px_28px_rgba(0,0,0,0.22)] ${wordClass} ${s.word}`}>
              {displayWord}
            </div>
          )}
          <div className="flex items-end justify-between mt-auto">
            <span
              className={`font-mono text-[11px] font-medium tracking-[0.14em] ${
                hasImage ? 'text-[#F0EEDF]' : s.ink
              }`}
            >
              {artistCode}
            </span>
            {dateLabel && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  hasImage ? 'text-[#F0EEDF]/85' : s.muted
                }`}
              >
                {dateLabel}
              </span>
            )}
          </div>
        </div>
      )}

      {variant === 'thumb' && !hasImage && (
        <div className="relative z-10 flex h-full items-center justify-center p-2">
          <span className={`font-poster whitespace-nowrap ${wordClass} ${s.word}`}>
            {displayWord}
          </span>
        </div>
      )}

      {(variant === 'hero' || variant === 'banner') && !hasImage && (
        <div className="pointer-events-none absolute right-6 top-6 bottom-6 hidden md:flex items-center justify-end pr-4 opacity-90">
          <span className={`font-poster whitespace-nowrap drop-shadow-[0_12px_36px_rgba(0,0,0,0.28)] ${wordClass} ${s.word}`}>
            {displayWord}
          </span>
        </div>
      )}
    </div>
  );
}
