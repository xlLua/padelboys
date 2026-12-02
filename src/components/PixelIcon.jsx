import { ICONS, greyedOut } from '../lib/icons.js'
import { avatarToRects } from '../lib/pixels.js'

// Draws an icon from src/lib/icons.js the same way Avatar draws a player: the
// 10x8 art in a 10x10 tile at avatar size. With no accent band underneath, the
// art sits one row down so it's centred in the tile. `off` greys it out.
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
      <g transform="translate(0 1)">
        {avatarToRects(art).map((r, i) => (
          <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
        ))}
      </g>
    </svg>
  )
}
