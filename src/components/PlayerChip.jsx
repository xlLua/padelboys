import Avatar from './Avatar.jsx'

// An avatar with the player's name underneath, for the line-ups on the home
// and matches cards.
export default function PlayerChip({ player, framed = false }) {
  return (
    <span className="pchip">
      {framed ? (
        <span className="pa">
          <Avatar player={player} className="sm" />
        </span>
      ) : (
        <Avatar player={player} className="sm" />
      )}
      <span className="nm p2">{player.name}</span>
    </span>
  )
}
