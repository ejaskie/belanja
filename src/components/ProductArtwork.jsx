import 'react';

const PALETTES = {
  terracotta: {
    bg: '#1C1615',
    primary: '#E05A3A',
    secondary: '#F2C6B8',
    stroke: '#3A2B28',
  },
  sage: {
    bg: '#141B18',
    primary: '#3D7A5A',
    secondary: '#C7E0D3',
    stroke: '#25352E',
  },
  cobalt: {
    bg: '#14171F',
    primary: '#3B68B8',
    secondary: '#C8D8F5',
    stroke: '#262F42',
  },
  ochre: {
    bg: '#1C1913',
    primary: '#C78A28',
    secondary: '#EFE0BE',
    stroke: '#383122',
  },
};

export default function ProductArtwork({ style = 'grid', accent = 'terracotta', format = 'ZIP' }) {
  const palette = PALETTES[accent] || PALETTES.terracotta;

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{ backgroundColor: palette.bg }}
    >
      <svg
        viewBox="0 0 320 180"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Architectural grid background */}
        <defs>
          <pattern
            id={`grid-${style}-${accent}`}
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke={palette.stroke}
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="320" height="180" fill={`url(#grid-${style}-${accent})`} />

        {style === 'grid' && (
          <>
            <rect x="32" y="32" width="96" height="96" fill={palette.primary} />
            <rect
              x="160"
              y="32"
              width="128"
              height="40"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1.5"
            />
            <rect x="160" y="88" width="60" height="60" fill={palette.secondary} />
            <circle cx="258" cy="118" r="28" fill="none" stroke={palette.primary} strokeWidth="2" />
          </>
        )}

        {style === 'ledger' && (
          <>
            <line x1="32" y1="42" x2="288" y2="42" stroke={palette.secondary} strokeWidth="1.5" />
            <line x1="32" y1="74" x2="220" y2="74" stroke={palette.primary} strokeWidth="6" />
            <line x1="32" y1="106" x2="288" y2="106" stroke={palette.stroke} strokeWidth="1.5" />
            <line x1="32" y1="138" x2="180" y2="138" stroke={palette.secondary} strokeWidth="2" />
            <rect x="244" y="114" width="44" height="34" fill={palette.primary} />
          </>
        )}

        {style === 'blueprint' && (
          <>
            <circle cx="160" cy="90" r="58" fill="none" stroke={palette.secondary} strokeWidth="1.2" />
            <circle cx="160" cy="90" r="34" fill={palette.primary} />
            <line x1="60" y1="90" x2="260" y2="90" stroke={palette.secondary} strokeWidth="1" strokeDasharray="4 4" />
            <line x1="160" y1="16" x2="160" y2="164" stroke={palette.secondary} strokeWidth="1" strokeDasharray="4 4" />
          </>
        )}

        {style === 'strata' && (
          <>
            <rect x="32" y="28" width="256" height="22" fill={palette.secondary} />
            <rect x="32" y="62" width="200" height="22" fill={palette.primary} />
            <rect x="32" y="96" width="232" height="22" fill="none" stroke={palette.secondary} strokeWidth="1.5" />
            <rect x="32" y="130" width="144" height="22" fill={palette.primary} />
          </>
        )}

        {style === 'bauhaus' && (
          <>
            <path d="M 48 148 A 64 64 0 0 1 176 148 Z" fill={palette.primary} />
            <rect x="192" y="36" width="80" height="80" fill={palette.secondary} />
            <circle cx="232" cy="136" r="16" fill={palette.primary} />
          </>
        )}

        {style === 'orbit' && (
          <>
            <ellipse
              cx="160"
              cy="90"
              rx="105"
              ry="38"
              transform="rotate(-14 160 90)"
              fill="none"
              stroke={palette.secondary}
              strokeWidth="1.5"
            />
            <circle cx="160" cy="90" r="26" fill={palette.primary} />
            <circle cx="246" cy="68" r="8" fill={palette.secondary} />
          </>
        )}
      </svg>

      {/* Format Tag */}
      <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 text-[10px] font-mono font-medium tracking-wider bg-[#0D0D0F]/90 text-zinc-100 border border-zinc-700">
        {format}
      </span>
    </div>
  );
}