const LABELS = [
  { x: 28, name: 'Milk', was: '₹60', now: '₹48', off: '20%', sticker: [122, 168] },
  { x: 178, name: 'Bread', was: '₹45', now: '₹36', off: '20%', sticker: [292, 214] },
  { x: 328, name: 'Berries', was: '₹180', now: '₹153', off: '15%', sticker: [446, 232] },
  { x: 478, name: 'Salad', was: '₹90', now: '₹76.50', off: '15%', sticker: [590, 226] },
] as const

const BERRIES = [
  [352, 284], [376, 280], [400, 284], [424, 280], [446, 285], [364, 264], [388, 260], [412, 263], [434, 262],
  [378, 244], [402, 242], [422, 246],
]

/** A shelf at the end of the day: the stickers land one by one, light from the upper left. */
export function Shelf() {
  return (
    <svg
      className="shelf"
      viewBox="0 0 640 440"
      role="img"
      aria-label="Milk, bread, berries and salad on a shop shelf, each marked down by 15 or 20 percent"
    >
      <rect width="640" height="440" rx="28" fill="#14573f" />
      <path d="M0 28A28 28 0 0 1 28 0H612A28 28 0 0 1 640 28V70H0Z" fill="#0f4834" />
      <rect y="70" width="640" height="10" fill="#1d6d50" />
      <path d="M0 80H640V112L0 96Z" fill="#0f4834" opacity=".6" />
      <rect y="306" width="640" height="24" fill="#0f4834" opacity=".7" />

      <g>
        <path d="M44 170 62 132H116L134 170V320H44Z" fill="#fbfdff" />
        <path d="M104 170 116 132 134 170V320H104Z" fill="#d3e2ea" />
        <rect x="60" y="118" width="58" height="16" rx="3" fill="#e6eff4" />
        <path d="M44 214H134V272H44Z" fill="#2f86d1" />
        <path d="M104 214H134V272H104Z" fill="#226aa9" />
        <text x="74" y="250" className="pack">Milk</text>
      </g>

      <g>
        <path d="M186 320V250C166 214 194 192 222 192H274C304 192 328 214 308 250V320Z" fill="#c9803f" />
        <path d="M194 320V252C178 222 200 202 224 202H254C280 202 300 222 284 252V320Z" fill="#f1cf9a" />
        <path d="M210 232C222 220 242 218 258 226M208 262H270M212 290H262" className="crumb" />
      </g>

      <g>
        {BERRIES.map(([cx, cy], i) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r="15" fill={i % 3 === 0 ? '#5b2a6e' : '#d43a4c'} />
            <circle cx={cx - 5} cy={cy - 5} r="4" fill="#fff" opacity=".35" />
          </g>
        ))}
        <path d="M332 276H468L456 320H344Z" fill="#e9f5f1" opacity=".72" />
        <path d="M332 276H468L466 284H334Z" fill="#fff" />
      </g>

      <g>
        <ellipse cx="516" cy="262" rx="26" ry="22" fill="#8fd14f" />
        <ellipse cx="552" cy="250" rx="32" ry="28" fill="#a9e05f" />
        <ellipse cx="588" cy="262" rx="26" ry="22" fill="#74bd3d" />
        <circle cx="534" cy="262" r="11" fill="#ef5a45" />
        <circle cx="574" cy="264" r="10" fill="#ef5a45" />
        <path d="M480 268H624C622 300 600 320 576 320H528C504 320 482 300 480 268Z" fill="#fdf8ec" />
        <path d="M584 268H624C622 300 600 320 576 320H560C578 306 584 288 584 268Z" fill="#e3dac2" />
      </g>

      <rect y="320" width="640" height="12" fill="#fff" />
      <rect y="332" width="640" height="78" fill="#dfe9e2" />
      <path d="M0 410H640V412A28 28 0 0 1 612 440H28A28 28 0 0 1 0 412Z" fill="#0a3326" />

      {LABELS.map(({ x, name, was, now, off, sticker }, i) => (
        <g key={name}>
          <rect x={x} y="342" width="134" height="58" rx="6" fill="#fff" />
          <text x={x + 12} y="363" className="label-name">{name}</text>
          <text x={x + 122} y="363" textAnchor="end" className="label-was">{was}</text>
          <text x={x + 12} y="390" className="label-now">{now}</text>
          <g transform={`translate(${sticker.join(' ')})`}>
            <g className="sticker" style={{ animationDelay: `${500 + i * 260}ms` }}>
              <circle cy="3" r="33" fill="#06281d" opacity=".35" />
              <circle r="33" fill="var(--sticker)" />
              <text y="3" textAnchor="middle" className="off">{off}</text>
              <text y="18" textAnchor="middle" className="off-word">off</text>
            </g>
          </g>
        </g>
      ))}
    </svg>
  )
}
