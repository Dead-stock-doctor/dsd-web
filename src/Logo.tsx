/** The logo for dark backgrounds, 737 by 138 units. The worm hangs just below the letters. */
export function Logo({ height }: { height: number }) {
  return (
    <img
      className="logo"
      src="/logo.svg"
      width={Math.round((height * 737) / 138)}
      height={height}
      alt="RotBusters"
    />
  )
}
