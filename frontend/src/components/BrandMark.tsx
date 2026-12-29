interface BrandMarkProps {
  className?: string;
  color?: string;
}

/**
 * Official KUUNGA concentric U Brandmark (Brand Guidelines p.1, 6, 17).
 * Rendered strictly upright without stretching or distortion (p.7).
 */
export function KuungaEmblem({className = 'w-10 h-10', color = 'currentColor'}: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="KUUNGA Emblem"
    >
      {/* 4 concentric parallel U-lines matching the brand guidelines */}
      <path
        d="M16 12 V54 C16 74.9868 31.2223 90 50 90 C68.7777 90 84 74.9868 84 54 V12"
        stroke={color}
        strokeWidth="4.6"
        strokeLinecap="square"
      />
      <path
        d="M25 12 V54 C25 69.8 36.1929 81 50 81 C63.8071 81 75 69.8 75 54 V12"
        stroke={color}
        strokeWidth="4.6"
        strokeLinecap="square"
      />
      <path
        d="M34 12 V54 C34 64.5 41.1634 72 50 72 C58.8366 72 66 64.5 66 54 V12"
        stroke={color}
        strokeWidth="4.6"
        strokeLinecap="square"
      />
      <path
        d="M43 12 V54 C43 59.3 46.134 63 50 63 C53.866 63 57 59.3 57 54 V12"
        stroke={color}
        strokeWidth="4.6"
        strokeLinecap="square"
      />
    </svg>
  );
}

/**
 * Official KUUNGA multi-line geometric wordmark (always ALL CAPS, Guidelines p.5).
 * Preserves aspect ratio strictly per brand usage rules (p.7).
 */
export function KuungaWordmark({className = 'h-6 w-auto', color = 'currentColor'}: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 388 54"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="KUUNGA"
    >
      {/* K */}
      <g stroke={color} strokeWidth="2.8" strokeLinecap="square" strokeLinejoin="miter">
        <line x1="4" y1="4" x2="4" y2="50" />
        <line x1="10" y1="4" x2="10" y2="50" />
        <line x1="16" y1="4" x2="16" y2="50" />
        <line x1="22" y1="4" x2="22" y2="50" />

        <line x1="22" y1="24" x2="44" y2="4" />
        <line x1="25" y1="27" x2="50" y2="4" />
        <line x1="22" y1="30" x2="44" y2="50" />
        <line x1="25" y1="27" x2="50" y2="50" />
        <line x1="31" y1="27" x2="56" y2="4" />
        <line x1="31" y1="27" x2="56" y2="50" />
      </g>

      {/* U1 */}
      <g stroke={color} strokeWidth="2.8" strokeLinecap="square">
        <path d="M68 4 V27 C68 41.5 78.5 50 92 50 C105.5 50 116 41.5 116 27 V4" />
        <path d="M74 4 V27 C74 37.5 82 44 92 44 C102 44 110 37.5 110 27 V4" />
        <path d="M80 4 V27 C80 33.8 85.4 38 92 38 C98.6 38 104 33.8 104 27 V4" />
        <path d="M86 4 V26.5 C86 30 88.6 32 92 32 C95.4 32 98 30 98 26.5 V4" />
      </g>

      {/* U2 */}
      <g stroke={color} strokeWidth="2.8" strokeLinecap="square">
        <path d="M130 4 V27 C130 41.5 140.5 50 154 50 C167.5 50 178 41.5 178 27 V4" />
        <path d="M136 4 V27 C136 37.5 144 44 154 44 C164 44 172 37.5 172 27 V4" />
        <path d="M142 4 V27 C142 33.8 147.4 38 154 38 C160.6 38 166 33.8 166 27 V4" />
        <path d="M148 4 V26.5 C148 30 150.6 32 154 32 C157.4 32 160 30 160 26.5 V4" />
      </g>

      {/* N */}
      <g stroke={color} strokeWidth="2.8" strokeLinecap="square" strokeLinejoin="miter">
        <line x1="194" y1="4" x2="194" y2="50" />
        <line x1="200" y1="4" x2="200" y2="50" />
        <line x1="206" y1="4" x2="206" y2="50" />

        <line x1="206" y1="4" x2="232" y2="50" />
        <line x1="212" y1="4" x2="238" y2="50" />
        <line x1="218" y1="4" x2="244" y2="50" />

        <line x1="244" y1="4" x2="244" y2="50" />
        <line x1="250" y1="4" x2="250" y2="50" />
      </g>

      {/* G */}
      <g stroke={color} strokeWidth="2.8" strokeLinecap="square">
        <path d="M312 15 C307 8 299 4 290 4 C274.5 4 264 14 264 27 C264 40 274.5 50 290 50 C304 50 315 41 316 28 H292" />
        <path d="M306 18 C302.5 13 296.8 10 290 10 C278 10 270 17.5 270 27 C270 36.5 278 44 290 44 C300 44 307.5 39 309.5 34 H292" />
        <path d="M300 20 C297.5 17 294 16 290 16 C282 16 276 20.8 276 27 C276 33.2 282 38 290 38 C295.8 38 300 35.8 302.5 33" />
      </g>

      {/* A */}
      <g stroke={color} strokeWidth="2.8" strokeLinecap="square" strokeLinejoin="miter">
        <line x1="328" y1="50" x2="352" y2="4" />
        <line x1="335" y1="50" x2="356" y2="10" />
        <line x1="342" y1="50" x2="356" y2="23" />

        <line x1="384" y1="50" x2="360" y2="4" />
        <line x1="377" y1="50" x2="356" y2="10" />
        <line x1="370" y1="50" x2="356" y2="23" />
      </g>
    </svg>
  );
}
