import React from 'react';

interface VexoraLogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

export const VexoraLogo: React.FC<VexoraLogoProps> = ({
  size = 40,
  showWordmark = true,
  showTagline = false,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div
        className="relative flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <div
          className="absolute inset-0 rounded-xl opacity-55 blur-md"
          style={{
            background:
              'radial-gradient(circle at 30% 25%, rgba(0,240,255,0.45), rgba(139,92,246,0.28) 70%, transparent 100%)',
          }}
        />
        <svg
          width={size}
          height={size}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 drop-shadow-[0_0_12px_rgba(0,240,255,0.35)]"
          aria-label="VEXORA Logo"
        >
          <defs>
            <linearGradient id={`vx-shield-${uid}`} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#00F0FF" />
              <stop offset="52%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
            <linearGradient id={`vx-inner-${uid}`} x1="16" y1="14" x2="48" y2="50" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0C1938" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#050A18" stopOpacity="0.96" />
            </linearGradient>
            <linearGradient id={`vx-v-${uid}`} x1="20" y1="22" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E0F7FF" />
              <stop offset="50%" stopColor="#00F0FF" />
              <stop offset="100%" stopColor="#A78BFA" />
            </linearGradient>
          </defs>

          {/* Outer geometric shield frame */}
          <path
            d="M32 4.5L53.5 13.8C54.4 14.2 55 15.1 55 16.1V30.8C55 44.8 45.7 55.6 32.6 59.4C32.2 59.5 31.8 59.5 31.4 59.4C18.3 55.6 9 44.8 9 30.8V16.1C9 15.1 9.6 14.2 10.5 13.8L32 4.5Z"
            fill={`url(#vx-inner-${uid})`}
            stroke={`url(#vx-shield-${uid})`}
            strokeWidth="2.4"
          />

          {/* Abstract faceted cyber lattice lines */}
          <path
            d="M32 9.5L49 17V30.5C49 41.3 41.8 49.9 32 53.5C22.2 49.9 15 41.3 15 30.5V17L32 9.5Z"
            stroke="rgba(125, 211, 252, 0.25)"
            strokeWidth="1.1"
            strokeDasharray="3 2.5"
          />

          {/* Digital node ticks */}
          <path d="M13 24H18M46 24H51M32 9.5V14.5" stroke="#38BDF8" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" />

          {/* VEXORA geometric V core */}
          <path
            d="M21.5 23.5L32 43.5L42.5 23.5"
            stroke={`url(#vx-v-${uid})`}
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Cyber iris apex diamond */}
          <path
            d="M32 17.5L36.2 21.7L32 25.9L27.8 21.7L32 17.5Z"
            fill="#00F0FF"
            fillOpacity="0.9"
          />
          <circle cx="32" cy="21.7" r="1.35" fill="#040814" />
        </svg>
      </div>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-lg font-bold tracking-[0.14em] bg-gradient-to-r from-white via-cyan-200 to-violet-300 bg-clip-text text-transparent">
              VEXORA
            </span>
            <span className="hidden sm:inline-block text-[9px] font-mono-code uppercase tracking-widest px-1.5 py-0.5 rounded bg-cyan-400/10 text-cyan-300 border border-cyan-400/25">
              SEC
            </span>
          </div>
          {showTagline && (
            <span className="text-[10px] tracking-[0.08em] text-slate-400 mt-1">
              See the Risk. Secure the Future.
            </span>
          )}
        </div>
      )}
    </div>
  );
};
