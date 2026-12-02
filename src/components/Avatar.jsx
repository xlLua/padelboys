import { speciesArt } from '../lib/avatars.js'
import { avatarToRects, isLegacyAvatar, isValidAvatar } from '../lib/pixels.js'

// Players who have drawn an avatar render from that; everyone else still falls
// back to their fixed species art, so an un-backfilled row never renders blank.
export default function Avatar({ player, className = '' }) {
  // A player id the roster doesn't know (or hasn't loaded yet) draws an empty
  // tile rather than taking the whole app down.
  if (!player) return <svg className={`av ${className}`.trim()} viewBox="0 0 10 10" />
  const rects = isValidAvatar(player.avatar) || isLegacyAvatar(player.avatar)
    ? avatarToRects(player.avatar)
    : speciesArt(player.species, player)
  return (
    <svg className={`av ${className}`.trim()} viewBox="0 0 10 10" shapeRendering="crispEdges">
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
      ))}
      <rect y="8" width="10" height="2" fill={player.accent} />
    </svg>
  )
}
