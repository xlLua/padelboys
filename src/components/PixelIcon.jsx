import { ICONS, greyedOut } from '../lib/icons.js'
import { avatarToRects } from '../lib/pixels.js'

// Draws an icon from src/lib/icons.js the same way Avatar draws a player: a
// 10x10 tile at avatar size. `off` greys it out.
export default function PixelIcon({ name, off = false, title }) {
  const art = off ? greyedOut(ICONS[name]) : ICONS[name]
  return (
    <svg
      className="av sm picon"
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {avatarToRects(art).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
      ))}
    </svg>
  )
}
