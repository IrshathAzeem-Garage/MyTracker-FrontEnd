import type { MedalCategory } from '../../../domain/honor';

export function MedalArtwork({
  category,
  earned,
  size = 64,
  sunburst = false,
}: {
  category: MedalCategory;
  earned: boolean;
  size?: number;
  sunburst?: boolean;
}) {
  const outerRing = earned ? '#8A6B32' : '#BCC6B6';
  const innerDisc = earned ? '#E8D5B5' : '#E3E9DF';
  const ribbon = earned ? '#667653' : '#BAC4B4';
  const glyph = earned ? '#344333' : '#8E9988';

  const vb = sunburst ? '-24 -24 148 160' : '0 0 100 112';

  return (
    <svg
      width={size}
      height={sunburst ? size : Math.round(size * 1.12)}
      viewBox={vb}
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {sunburst &&
        Array.from({ length: 20 }, (_, i) => {
          const angle = (i * 360) / 20;
          return (
            <rect
              key={i}
              x="47"
              y="-18"
              width="6"
              height="20"
              rx="2"
              fill="#667653"
              opacity={0.75}
              transform={`rotate(${angle} 50 48)`}
            />
          );
        })}

      {/* Ribbon tails */}
      <path d="M35 72 L24 106 L37 98 L46 108 L50 76 Z" fill={ribbon} />
      <path d="M65 72 L76 106 L63 98 L54 108 L50 76 Z" fill={ribbon} />

      {/* Outer medal ring */}
      <circle cx="50" cy="48" r="34" fill={outerRing} />
      {/* Inner disc */}
      <circle cx="50" cy="48" r="26" fill={innerDisc} />

      {/* Category glyph */}
      {category === 'discipline' && (
        <path
          d="M50 29 C54 37 62 41 62 51 C62 59 56.5 64 50 64 C43.5 64 38 59 38 51 C38 45 41 41 44 38 C44 43 46.5 46 49 46 C52.5 41 47.5 36 50 29 Z"
          fill={glyph}
        />
      )}

      {category === 'achiever' && (
        <g fill={glyph}>
          <rect x="40" y="32" width="3.5" height="32" rx="1.5" />
          <path d="M43.5 33 L63 39.5 L43.5 47 Z" />
        </g>
      )}

      {category === 'freedom' && (
        <path
          d="M50 31 L63 36.5 V47 C63 55.5 57.5 62 50 65 C42.5 62 37 55.5 37 47 V36.5 L50 31 Z"
          fill={glyph}
        />
      )}
    </svg>
  );
}
