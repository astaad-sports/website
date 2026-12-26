import { newYearPhase } from "@/lib/new-year";

/** Where the bulbs hang on one swag of wire, 132px wide. */
const BULBS = [
  { x: 14, y: 6 },
  { x: 40, y: 11.5 },
  { x: 66, y: 13.5 },
  { x: 92, y: 11.5 },
  { x: 118, y: 6 },
];

function Bulb({ x, y }: { x: number; y: number }) {
  return (
    <>
      <circle cx={x} cy={y + 6} r="9" fill="url(#ny-glow)" />
      <rect x={x - 1.6} y={y - 1} width="3.2" height="3.4" rx="0.8" fill="#0e0e0e" />
      <ellipse cx={x} cy={y + 6} rx="3" ry="4" fill="#fec502" stroke="#b88a00" strokeWidth="0.6" />
    </>
  );
}

/**
 * A string of yellow bulbs hanging from the header, on the pages customers
 * see, while the New Year look is up. Every other bulb dims in turn. It
 * scrolls away with the page and lets every tap through.
 */
export function PartyLights() {
  if (!newYearPhase()) return null;
  return (
    <div aria-hidden="true" data-party-lights className="pointer-events-none relative z-30 h-0">
      <svg width="100%" height="32" className="absolute inset-x-0 top-0 block">
        <defs>
          <radialGradient id="ny-glow">
            <stop offset="0" stopColor="#fec502" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fec502" stopOpacity="0" />
          </radialGradient>
          <pattern id="ny-wire" width="132" height="32" patternUnits="userSpaceOnUse">
            <path d="M0 0 Q66 27 132 0" fill="none" stroke="#0e0e0e" strokeWidth="2.4" />
            <path d="M0 0 Q66 27 132 0" fill="none" stroke="#5f5e5e" strokeWidth="1" />
          </pattern>
          {[0, 1].map((turn) => (
            <pattern key={turn} id={`ny-bulbs-${turn}`} width="264" height="32" patternUnits="userSpaceOnUse">
              {[...BULBS, ...BULBS.map((bulb) => ({ ...bulb, x: bulb.x + 132 }))].map(
                (bulb, index) => index % 2 === turn && <Bulb key={bulb.x} {...bulb} />
              )}
            </pattern>
          ))}
        </defs>
        <rect width="100%" height="32" fill="url(#ny-wire)" />
        <rect width="100%" height="32" fill="url(#ny-bulbs-0)" className="party-bulbs" />
        <rect width="100%" height="32" fill="url(#ny-bulbs-1)" className="party-bulbs [animation-delay:-1.1s]" />
      </svg>
    </div>
  );
}
