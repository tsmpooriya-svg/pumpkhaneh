import type { ArtKey } from './data'

/* Line drawings in the style of a parts datasheet. 100x100 viewBox, currentColor strokes. */

const balls = (r: number, count: number, cx = 50, cy = 50, size = 4.2) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    return <circle key={i} cx={cx + r * Math.cos(a)} cy={cy + r * Math.sin(a)} r={size} />
  })

const vanes = (count: number, r1: number, r2: number, sweep: number, cx = 50, cy = 50) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    const b = a + sweep
    const x1 = cx + r1 * Math.cos(a)
    const y1 = cy + r1 * Math.sin(a)
    const x2 = cx + r2 * Math.cos(b)
    const y2 = cy + r2 * Math.sin(b)
    const mx = cx + ((r1 + r2) / 2) * Math.cos(a + sweep * 0.25)
    const my = cy + ((r1 + r2) / 2) * Math.sin(a + sweep * 0.25)
    return <path key={i} d={`M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`} />
  })

const drawings: Record<ArtKey, React.ReactNode> = {
  bearing: (
    <>
      <circle cx="50" cy="50" r="38" />
      <circle cx="50" cy="50" r="31" />
      <circle cx="50" cy="50" r="19" />
      <circle cx="50" cy="50" r="13" />
      {balls(25, 9)}
    </>
  ),
  seal: (
    <>
      <rect x="20" y="30" width="16" height="40" rx="2" />
      <path d="M36 36h10M36 64h10" />
      <path d="M46 34c3 0 3 4 6 4s3-4 6-4 3 4 6 4 3-4 6-4M46 66c3 0 3-4 6-4s3 4 6 4 3-4 6-4 3 4 6 4" />
      <path d="M46 34v32M70 34v32" />
      <rect x="70" y="30" width="10" height="40" rx="2" />
      <path d="M8 50h84" strokeDasharray="4 3" />
    </>
  ),
  impeller: (
    <>
      <circle cx="50" cy="50" r="40" />
      <circle cx="50" cy="50" r="10" />
      <circle cx="50" cy="50" r="4" />
      {vanes(7, 10, 40, 1.1)}
    </>
  ),
  adapter: (
    <>
      <path d="M18 28h64v8H18zM18 64h64v8H18z" />
      <path d="M26 36l8 28M74 36l-8 28" />
      <circle cx="50" cy="50" r="9" />
      <circle cx="24" cy="32" r="1.6" />
      <circle cx="76" cy="32" r="1.6" />
      <circle cx="24" cy="68" r="1.6" />
      <circle cx="76" cy="68" r="1.6" />
    </>
  ),
  diaphragm: (
    <>
      <path d="M30 22h40" />
      <path d="M30 22c-6 0-10 6-10 14v18c0 14 14 26 30 26s30-12 30-26V36c0-8-4-14-10-14" />
      <path d="M26 44c8 6 40 6 48 0" strokeDasharray="3 3" />
      <rect x="44" y="12" width="12" height="10" />
    </>
  ),
  coupling: (
    <>
      <rect x="14" y="30" width="28" height="40" rx="3" />
      <rect x="58" y="30" width="28" height="40" rx="3" />
      <path d="M42 36h4v8h-4M42 56h4v8h-4M58 44h-4v12h4" />
      <path d="M4 50h10M86 50h10" />
      <path d="M28 30v40M72 30v40" strokeDasharray="2 3" />
    </>
  ),
  thermostat: (
    <>
      <rect x="22" y="14" width="56" height="72" rx="6" />
      <circle cx="50" cy="44" r="16" />
      <path d="M50 44l8-8" />
      <path d="M36 70h28M36 76h16" />
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (0.8 + (i / 8) * 1.4)
        return <path key={i} d={`M${50 + 19 * Math.cos(a)} ${44 + 19 * Math.sin(a)}L${50 + 22 * Math.cos(a)} ${44 + 22 * Math.sin(a)}`} />
      })}
    </>
  ),
  immersion: (
    <>
      <rect x="30" y="10" width="40" height="28" rx="4" />
      <circle cx="50" cy="24" r="7" />
      <path d="M42 38h16v6H42z" />
      <path d="M46 44v40a4 4 0 008 0V44" />
      <path d="M50 52v28" strokeDasharray="2 3" />
    </>
  ),
  hvac: (
    <>
      <rect x="32" y="10" width="36" height="80" rx="8" />
      <rect x="38" y="18" width="24" height="16" rx="2" />
      <circle cx="50" cy="48" r="5" />
      <circle cx="42" cy="62" r="2.5" />
      <circle cx="58" cy="62" r="2.5" />
      <circle cx="42" cy="72" r="2.5" />
      <circle cx="58" cy="72" r="2.5" />
    </>
  ),
  relay: (
    <>
      <rect x="20" y="22" width="60" height="50" rx="4" />
      <path d="M20 36h60" />
      <path d="M30 72v12M42 72v12M58 72v12M70 72v12" />
      <circle cx="34" cy="29" r="2.4" />
      <path d="M48 48l-4 10h8l-4 10" />
    </>
  ),
  burner: (
    <>
      <rect x="10" y="40" width="40" height="30" rx="4" />
      <path d="M50 48h26v14H50" />
      <path d="M76 44h6v22h-6" />
      <path d="M86 55c4-4 2-10 6-14 0 6 4 8 2 14-1 3-5 5-8 0z" />
      <path d="M22 70v12M38 70v12M16 82h28" />
      <circle cx="30" cy="55" r="7" />
    </>
  ),
  motor: (
    <>
      <rect x="24" y="28" width="52" height="44" rx="6" />
      <path d="M32 28v44M40 28v44M48 28v44M56 28v44M64 28v44" strokeDasharray="1 4" />
      <path d="M8 50h16M76 50h16" />
      <path d="M28 72l-4 10h12l-2-10M72 72l4 10H64l2-10" />
    </>
  ),
  pressure: (
    <>
      <rect x="22" y="18" width="56" height="44" rx="5" />
      <circle cx="50" cy="40" r="13" />
      <path d="M50 40l7-6" />
      <path d="M44 62h12v10H44zM46 72h8v12h-8z" />
      <path d="M40 84h20" />
    </>
  ),
  smart: (
    <>
      <rect x="28" y="14" width="44" height="54" rx="6" />
      <circle cx="50" cy="36" r="12" />
      <path d="M50 36l-6 6" />
      <path d="M36 56h28" />
      <path d="M40 68v10h-8M60 68v10h8M50 68v18" />
      <path d="M26 86h48" />
    </>
  ),
  gas: (
    <>
      <path d="M36 26h28v-6a4 4 0 00-4-4H40a4 4 0 00-4 4z" />
      <path d="M44 16V8h12v8" />
      <path d="M30 34c0-5 4-8 8-8h24c4 0 8 3 8 8v44c0 5-4 8-8 8H38c-4 0-8-3-8-8z" />
      <path d="M30 46h40M30 70h40" />
    </>
  ),
  valve: (
    <>
      <path d="M8 46h18v-6h48v6h18v16H74v6H26v-6H8z" />
      <path d="M50 40V24" />
      <path d="M34 18h32" strokeWidth="4" />
      <circle cx="50" cy="54" r="8" />
    </>
  ),
  pipe: (
    <>
      <ellipse cx="50" cy="50" rx="36" ry="14" />
      <ellipse cx="50" cy="50" rx="28" ry="9" />
      <ellipse cx="50" cy="50" rx="20" ry="5" />
      <path d="M86 50v14c0 4-4 6-8 6H62" />
    </>
  ),
  chlorine: (
    <>
      <path d="M28 30h44v50a6 6 0 01-6 6H34a6 6 0 01-6-6z" />
      <path d="M24 22h52v8H24z" />
      <circle cx="42" cy="54" r="7" />
      <circle cx="58" cy="62" r="7" />
      <circle cx="46" cy="72" r="5" />
    </>
  ),
  fan: (
    <>
      <circle cx="50" cy="50" r="40" />
      <circle cx="50" cy="50" r="7" />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * 360
        return <path key={i} transform={`rotate(${a} 50 50)`} d="M50 43c-2-12 4-24 16-28 4 10 0 22-10 30" />
      })}
    </>
  ),
  tank: (
    <>
      <path d="M30 22c0-4 9-8 20-8s20 4 20 8v52c0 4-9 8-20 8s-20-4-20-8z" />
      <path d="M30 44c0 4 9 8 20 8s20-4 20-8" strokeDasharray="3 3" />
      <path d="M44 82v8h12v-8M38 90h24" />
      <rect x="46" y="6" width="8" height="8" />
    </>
  ),
  pump: (
    <>
      <circle cx="62" cy="54" r="22" />
      <circle cx="62" cy="54" r="7" />
      <path d="M62 32V18h14v14" />
      <path d="M40 54H14v-18h20" />
      <rect x="8" y="58" width="34" height="18" rx="3" />
      <path d="M44 84h40" />
    </>
  ),
}

export function PartArt({ art, className = '' }: { art: ArtKey; className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {drawings[art]}
    </svg>
  )
}

/* Hero: an exploded technical view of a centrifugal pump impeller with dimension lines. */
export function HeroDrawing() {
  const cx = 260
  const cy = 250
  return (
    <svg viewBox="0 0 520 500" className="h-full w-full" fill="none" aria-hidden="true">
      <g stroke="var(--color-steel)" strokeLinecap="round" strokeLinejoin="round">
        {/* volute casing */}
        <path
          d={`M${cx} ${cy - 190} A190 190 0 1 1 ${cx - 190} ${cy} L${cx - 190} ${cy - 120} L${cx - 240} ${cy - 120} L${cx - 240} ${cy - 175} L${cx - 110} ${cy - 175}`}
          strokeWidth="1.5"
          opacity="0.55"
        />
        <circle cx={cx} cy={cy} r="168" strokeWidth="1" strokeDasharray="5 6" opacity="0.5" />

        {/* impeller, slowly turning */}
        <g>
          <circle cx={cx} cy={cy} r="140" strokeWidth="2" />
          <circle cx={cx} cy={cy} r="132" strokeWidth="1" opacity="0.5" />
          {Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2
            const b = a + 1.15
            const r1 = 40
            const r2 = 138
            const m = a + 0.35
            return (
              <path
                key={i}
                d={`M${cx + r1 * Math.cos(a)} ${cy + r1 * Math.sin(a)} Q${cx + 92 * Math.cos(m)} ${cy + 92 * Math.sin(m)} ${cx + r2 * Math.cos(b)} ${cy + r2 * Math.sin(b)}`}
                strokeWidth="2"
              />
            )
          })}
          <circle cx={cx} cy={cy} r="40" strokeWidth="2" />
          <circle cx={cx} cy={cy} r="18" strokeWidth="2" />
          <rect x={cx - 4} y={cy - 22} width="8" height="6" strokeWidth="1.5" />
        </g>

        {/* centre lines */}
        <path d={`M${cx - 215} ${cy}H${cx + 215}M${cx} ${cy - 215}V${cy + 215}`} strokeWidth="0.8" strokeDasharray="14 4 2 4" opacity="0.6" />

        {/* dimension: outer diameter */}
        <g strokeWidth="1" opacity="0.9">
          <path d={`M${cx - 140} ${cy + 200}V${cy + 222}M${cx + 140} ${cy + 200}V${cy + 222}`} />
          <path d={`M${cx - 136} ${cy + 214}H${cx + 136}`} />
          <path d={`M${cx - 136} ${cy + 214}l9 -4v8zM${cx + 136} ${cy + 214}l-9 -4v8z`} fill="var(--color-steel)" />
        </g>
        {/* dimension: hub */}
        <g strokeWidth="1" opacity="0.9">
          <path d={`M${cx + 40} ${cy}L${cx + 185} ${cy - 120}H${cx + 235}`} />
          <circle cx={cx + 40} cy={cy} r="3" fill="var(--color-steel)" />
        </g>
      </g>

      <g fill="var(--color-steel)" fontFamily="var(--font-mono)" fontSize="13" direction="ltr">
        <text x={cx} y={cy + 238} textAnchor="middle">Ø 160</text>
        <text x={cx + 190} y={cy - 128}>HUB Ø 42</text>
      </g>
    </svg>
  )
}
