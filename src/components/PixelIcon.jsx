import { ICONS, ICON_SIZE, greyedOut } from '../lib/icons.js'
import { avatarToRects } from '../lib/pixels.js'

// Draws an icon from src/lib/icons.js: its own 10x10 grid in the avatars'
// encoding, at 3 screen pixels per pixel. `off` greys it out.
export default function PixelIcon({ name, off = false, title }) {
  const art = off ? greyedOut(ICONS[name]) : ICONS[name]
  return (
    <svg
      className="picon"
      viewBox={`0 0 ${ICON_SIZE} ${ICON_SIZE}`}
      shapeRendering="crispEdges"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {avatarToRects(art, ICON_SIZE, ICON_SIZE).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
      ))}
    </svg>
  )
}
