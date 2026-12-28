import type { ReactNode } from 'react'

const ball = (cx: number, cy: number, r: number, fill: string) => (
  <g key={`${cx}-${cy}`}>
    <circle cx={cx} cy={cy} r={r} fill={fill} />
    <circle cx={cx - r / 3} cy={cy - r / 3} r={r / 4} fill="#fff" opacity=".4" />
  </g>
)

const BERRIES = [[30, 62], [42, 60], [54, 62], [66, 60], [36, 51], [48, 49], [60, 51], [42, 40], [54, 40]]

/** A tray under cling film, for meat and fish. */
const tray = (food: ReactNode) => (
  <>
    <path d="M8 58H88L80 88H16Z" fill="#dfe8e4" />
    <path d="M14 54H82V64H14Z" fill="#f7faf8" />
    {food}
    <path d="M18 40 34 34" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".6" />
  </>
)

/** A box or bag with a coloured band. */
const pack = (body: string, side: string, band: string, front: ReactNode) => (
  <>
    <path d="M22 14H66V88H22Z" fill={body} />
    <path d="M66 14 76 22V88H66Z" fill={side} />
    <path d="M22 28H66V40H22Z" fill={band} />
    {front}
  </>
)

const jar = (food: string, lid: string) => (
  <>
    <rect x="28" y="16" width="40" height="12" rx="3" fill={lid} />
    <path d="M24 38C24 31 28 28 32 28H64C68 28 72 31 72 38V80C72 85 69 88 64 88H32C27 88 24 85 24 80Z" fill={food} />
    <rect x="24" y="46" width="48" height="24" fill="#fff8e6" />
    <path d="M32 34V42" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".5" />
  </>
)

/** Drawn to match the shelf on the home page: flat shapes, light from the upper left, standing on y = 88. */
const ART: Record<string, ReactNode> = {
  MILK: (
    <>
      <path d="M26 34 36 14H60L70 34V88H26Z" fill="#fbfdff" />
      <path d="M56 34 60 14 70 34V88H56Z" fill="#d3e2ea" />
      <rect x="35" y="7" width="26" height="9" rx="2" fill="#2f86d1" />
      <path d="M26 48H56V72H26Z" fill="#2f86d1" />
      <path d="M56 48H70V72H56Z" fill="#226aa9" />
    </>
  ),
  BREAD: (
    <>
      <path d="M14 88V50C4 34 18 20 34 20H62C80 20 90 34 80 50V88Z" fill="#c9803f" />
      <path d="M18 88V51C10 36 22 26 36 26H52C68 26 78 36 70 51V88Z" fill="#f1cf9a" />
      <path d="M30 44C36 39 46 38 54 42M28 58H60M30 72H56" fill="none" stroke="#d9ab6c" strokeWidth="3.500" strokeLinecap="round" />
    </>
  ),
  BERRIES: (
    <>
      {BERRIES.map(([x, y], i) => ball(x, y, 9, i % 3 === 0 ? '#5b2a6e' : '#d43a4c'))}
      <path d="M14 60H82L75 88H21Z" fill="#e9f5f1" opacity=".78" />
      <path d="M14 60H82L81 65H15Z" fill="#fff" />
    </>
  ),
  SALAD: (
    <>
      <ellipse cx="28" cy="50" rx="16" ry="14" fill="#8fd14f" />
      <ellipse cx="49" cy="42" rx="20" ry="18" fill="#a9e05f" />
      <ellipse cx="69" cy="50" rx="16" ry="14" fill="#74bd3d" />
      {ball(38, 49, 7, '#ef5a45')}
      {ball(61, 50, 6, '#ef5a45')}
      <path d="M8 54H88C87 74 74 88 60 88H36C22 88 9 74 8 54Z" fill="#fdf8ec" />
      <path d="M66 54H88C87 74 74 88 60 88H52C62 80 66 68 66 54Z" fill="#e3dac2" />
    </>
  ),
  BUN: (
    <>
      <path d="M10 88V74H86V88Z" fill="#f1cf9a" />
      <path d="M10 74C10 58 20 50 30 50S48 58 48 74Z" fill="#c9803f" />
      <path d="M48 74C48 58 58 50 68 50S86 58 86 74Z" fill="#b86f31" />
      <path d="M28 52C28 38 38 31 48 31S68 38 68 52Z" fill="#d8924f" />
      <path d="M40 41 44 39M52 40 56 42M46 46 50 46M22 62 26 60M34 62 38 64M62 60 66 62M74 64 78 62" stroke="#fff3d6" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  CHICKEN: tray(
    <>
      <path d="M18 56C16 42 30 34 44 38C52 40 54 50 50 56Z" fill="#f7c3b4" />
      <path d="M44 56C42 40 58 32 70 38C82 44 82 54 76 58Z" fill="#f2ae9c" />
      <path d="M26 48C32 44 38 44 42 46M56 46C62 42 68 43 72 47" fill="none" stroke="#fbe0d8" strokeWidth="3" strokeLinecap="round" />
    </>,
  ),
  FISH: tray(
    <>
      <path d="M14 46C24 30 50 28 66 44L82 32V60L66 48C50 62 24 62 14 46Z" fill="#7fa6b8" />
      <path d="M14 46C26 54 48 56 66 46 50 62 24 62 14 46Z" fill="#d7e5ea" />
      <circle cx="25" cy="43" r="2.500" fill="#10231b" />
      <path d="M36 38C40 43 40 48 36 53M46 37C50 43 50 48 46 53" fill="none" stroke="#5f8799" strokeWidth="2.500" strokeLinecap="round" />
    </>,
  ),
  SPINACH: (
    <>
      <path d="M46 88C44 60 46 40 48 24" fill="none" stroke="#dff0c8" strokeWidth="5" />
      <path d="M48 10C64 22 64 44 48 56 32 44 32 22 48 10Z" fill="#3f9a4a" />
      <path d="M22 28C40 34 48 50 42 66 24 62 16 46 22 28Z" fill="#2f7f3d" />
      <path d="M74 28C56 34 48 50 54 66 72 62 80 46 74 28Z" fill="#58b457" />
      <path d="M36 62H60L56 88H40Z" fill="#86c95c" />
      <rect x="35" y="68" width="26" height="8" rx="2" fill="#ef5a45" />
    </>
  ),
  BANANA: (
    <>
      <path d="M44 14C22 32 12 56 20 80 26 88 36 84 36 78 32 56 40 36 52 20Z" fill="#f2bf26" />
      <path d="M46 14C36 36 34 62 48 84 56 90 64 84 62 78 50 60 48 38 54 18Z" fill="#ffd23f" />
      <path d="M48 14C52 38 62 60 80 70 88 70 90 62 85 57 70 48 60 32 57 14Z" fill="#ffe07a" />
      <path d="M43 8H58V19H43Z" fill="#7a5a1d" />
    </>
  ),
  CURD: (
    <>
      <path d="M18 40H78L72 88H24Z" fill="#fbfdff" />
      <path d="M62 40H78L72 88H58Z" fill="#d3e2ea" />
      <ellipse cx="48" cy="40" rx="32" ry="7" fill="#7cc4e8" />
      <path d="M21 56H75L73 74H23Z" fill="#7cc4e8" />
      <path d="M34 65C40 58 46 72 52 65S60 62 62 65" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  PANEER: (
    <>
      <path d="M12 54 48 42 84 54 48 68Z" fill="#fffdf4" />
      <path d="M12 54 48 68V88L12 74Z" fill="#f0e8d2" />
      <path d="M84 54 48 68V88L84 74Z" fill="#dfd4b6" />
      <path d="M30 34 48 28 66 34 48 41Z" fill="#fffdf4" />
      <path d="M30 34 48 41V56L30 49Z" fill="#f0e8d2" />
      <path d="M66 34 48 41V56L66 49Z" fill="#dfd4b6" />
    </>
  ),
  TOMATO: (
    <>
      {ball(28, 68, 20, '#e2463a')}
      {ball(68, 68, 20, '#d43a2f')}
      {ball(48, 46, 21, '#ef5a45')}
      <path d="M48 32 40 24M48 32 56 24M48 32V20M48 32 36 32M48 32 60 32" stroke="#3f9a4a" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  CAKE: (
    <>
      <path d="M10 58 62 44 86 58V88H10Z" fill="#f1cf9a" />
      <path d="M10 58 62 44 86 58 84 64 10 66Z" fill="#a9642c" />
      <path d="M10 74H86V80H10Z" fill="#fff3d6" />
      {ball(34, 50, 5, '#d43a4c')}
      {ball(54, 45, 5, '#d43a4c')}
    </>
  ),
  EGGS: (
    <>
      {[24, 48, 72].map((x) => (
        <path key={x} d={`M${x - 12} 60C${x - 12} 44 ${x - 6} 34 ${x} 34S${x + 12} 44 ${x + 12} 60Z`} fill={x === 48 ? '#f6dcc0' : '#eecba6'} />
      ))}
      <path d="M8 58H88L82 88H14Z" fill="#8aa79a" />
      <path d="M8 58H88L87 65H9Z" fill="#a8c0b5" />
    </>
  ),
  CHEESE: (
    <>
      <path d="M10 56 70 32 86 52V56Z" fill="#ffe07a" />
      <path d="M10 56H86V88H10Z" fill="#ffc93c" />
      <circle cx="28" cy="72" r="7" fill="#eba91d" />
      <circle cx="54" cy="66" r="5" fill="#eba91d" />
      <circle cx="68" cy="78" r="6" fill="#eba91d" />
    </>
  ),
  BUTTER: (
    <>
      <path d="M12 56 24 44H88L76 56Z" fill="#fff0b0" />
      <path d="M12 56H76V88H12Z" fill="#ffe07a" />
      <path d="M76 56 88 44V76L76 88Z" fill="#eac24d" />
      <path d="M36 56H76V88H36Z" fill="#2f86d1" />
      <path d="M36 56 48 44H88L76 56Z" fill="#5ba5e2" />
      <path d="M76 56 88 44V76L76 88Z" fill="#226aa9" />
    </>
  ),
  COCOA: pack('#7a4a2b', '#5c3720', '#f1cf9a', <ellipse cx="44" cy="62" rx="12" ry="16" fill="#b0713f" transform="rotate(20 44 62)" />),
  JAM: jar('#c22f45', '#fbfdff'),
  OATS: pack('#e9d3a4', '#cdb47e', '#0f7a50', (
    <path d="M44 78V50M44 58 35 51M44 58 53 51M44 68 35 61M44 68 53 61" fill="none" stroke="#9a7430" strokeWidth="4" strokeLinecap="round" />
  )),
  PASTA: pack('#2f86d1', '#226aa9', '#ffd23f', (
    <path d="M32 50V80M38 50V80M44 50V80M50 50V80M56 50V80" stroke="#ffe9a8" strokeWidth="4" strokeLinecap="round" />
  )),
}

const BAG = (
  <>
    <path d="M18 32H78L84 88H12Z" fill="#d9ab6c" />
    <path d="M62 32H78L84 88H64Z" fill="#c08f4e" />
    <path d="M34 42V28C34 12 62 12 62 28V42" fill="none" stroke="#7a5a1d" strokeWidth="5" strokeLinecap="round" />
  </>
)

/** The picture of a product, found by the first part of its SKU. The name is always beside it, so it is decoration. */
export function ProductArt({ sku, size }: { sku: string; size: number }) {
  return (
    <svg className="product-art" viewBox="0 0 96 96" width={size} height={size} aria-hidden>
      {ART[sku.split('-')[0]] ?? BAG}
    </svg>
  )
}
