export type ArtKey =
  | 'bearing' | 'seal' | 'impeller' | 'adapter' | 'diaphragm' | 'coupling' | 'thermostat'
  | 'immersion' | 'hvac' | 'relay' | 'burner' | 'motor' | 'pressure' | 'smart' | 'gas'
  | 'valve' | 'pipe' | 'chlorine' | 'fan' | 'tank' | 'pump'

/**
 * نقشه‌های خطی قطعات — به سبک برگه مشخصات فنی.
 * viewBox 100×100 با خط currentColor. هم آیکون دسته‌ها (کلید «part:<name>») و هم
 * تصویر پیش‌فرض محصولات (scripts/build-part-art.tsx) از همین‌جا ساخته می‌شوند.
 */

/** گرد کردن مختصات: محاسبه مثلثاتی سرور و مرورگر در رقم آخر فرق دارد و hydration را می‌شکند */
const rnd = (n: number) => Math.round(n * 100) / 100

const balls = (r: number, count: number, cx = 50, cy = 50, size = 4.2) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    return <circle key={i} cx={rnd(cx + r * Math.cos(a))} cy={rnd(cy + r * Math.sin(a))} r={size} />
  })

const vanes = (count: number, r1: number, r2: number, sweep: number, cx = 50, cy = 50) =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2
    const b = a + sweep
    const x1 = rnd(cx + r1 * Math.cos(a))
    const y1 = rnd(cy + r1 * Math.sin(a))
    const x2 = rnd(cx + r2 * Math.cos(b))
    const y2 = rnd(cy + r2 * Math.sin(b))
    const mx = rnd(cx + ((r1 + r2) / 2) * Math.cos(a + sweep * 0.25))
    const my = rnd(cy + ((r1 + r2) / 2) * Math.sin(a + sweep * 0.25))
    return <path key={i} d={`M${x1} ${y1} Q${mx} ${my} ${x2} ${y2}`} />
  })

export const partDrawings: Record<ArtKey, React.ReactNode> = {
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
        return <path key={i} d={`M${rnd(50 + 19 * Math.cos(a))} ${rnd(44 + 19 * Math.sin(a))}L${rnd(50 + 22 * Math.cos(a))} ${rnd(44 + 22 * Math.sin(a))}`} />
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

export const isArtKey = (k: string): k is ArtKey => k in partDrawings

export function PartArt({ art, className = '', strokeWidth = 1.6 }: { art: ArtKey; className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {partDrawings[art]}
    </svg>
  )
}

