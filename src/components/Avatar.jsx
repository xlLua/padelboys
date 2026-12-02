import { speciesArt } from '../lib/avatars.js'
import { GRID_H, GRID_W, avatarToRects, isValidAvatar } from '../lib/pixels.js'

const VIEW_BOX = `0 0 ${GRID_W} ${GRID_H}`

// Players who have drawn an avatar render from that; everyone else falls back
// to their premade character, so a row without a drawing never renders blank.
export default function Avatar({ player, className = '' }) {
  // A player id the roster doesn't know (or hasn't loaded yet) draws an empty
  // tile rather than taking the whole app down.
  if (!player) return <svg className={`av ${className}`.trim()} viewBox={VIEW_BOX} />
  const rects = isValidAvatar(player.avatar) ? avatarToRects(player.avatar) : speciesArt(player.species, player)
  return (
    <svg className={`av ${className}`.trim()} viewBox={VIEW_BOX} shapeRendering="crispEdges">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
      ))}
    </svg>
  )
}
