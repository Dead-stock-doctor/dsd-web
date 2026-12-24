/** The full logo on a transparent background, 1100 by 328 pixels. */
export function Logo({ height }: { height: number }) {
  return (
    <img
      className="logo"
      src="/logo.webp"
      width={Math.round((height * 1100) / 328)}
      height={height}
      alt="RotBusters.ai"
    />
  )
}
