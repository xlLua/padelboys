import { joinedPlayers } from '../lib/nights.js'

const NOTHING_BROUGHT = { balls: false, drinks: false }

function whoBrings(night, players, item) {
  return joinedPlayers(night, players)
    .filter((p) => night.bringing?.get(p.id)?.[item])
    .map((p) => p.name)
}

function BringLine({ label, names }) {
  return (
    <div className="bringline">
      <span className="lbl p2">{label}</span>
      <span className={names.length ? 'who' : 'who none'}>{names.length ? names.join(' + ') : 'NOBODY YET'}</span>
    </div>
  )
}

// Match logistics shared by the home and matches cards: whether the court is
// booked (anyone can flip it) and who brings balls / drinks (each joined
// player toggles their own).
export default function NightExtras({ night, players, me, onToggleCourtBooked, onToggleBringing }) {
  const booked = night.court_booked === true
  const joined = me ? night.playerIds.has(me.id) : false
  const mine = (me && night.bringing?.get(me.id)) ?? NOTHING_BROUGHT

  return (
    <div className="extras">
      <button
        type="button"
        className={`lever ${booked ? 'on' : ''}`}
        aria-pressed={booked}
        onClick={() => onToggleCourtBooked(night.id, !booked)}
      >
        <span className="track"><span className="knob"></span></span>
        <span className="txt">
          {booked ? 'COURT BOOKED' : 'COURT NOT BOOKED'}
          <small>{booked ? 'all set — see you there' : 'tap once someone has booked it'}</small>
        </span>
      </button>

      <BringLine label="BALLS" names={whoBrings(night, players, 'balls')} />
      <BringLine label="DRINKS" names={whoBrings(night, players, 'drinks')} />

      {joined && (
        <div className="bringrow">
          <span className="hint">I'LL BRING:</span>
          <button
            type="button"
            className={`bringbtn ${mine.balls ? 'on' : ''}`}
            aria-pressed={mine.balls}
            onClick={() => onToggleBringing(night.id, 'balls', !mine.balls)}
          >
            {mine.balls ? '✓ ' : ''}BALLS
          </button>
          <button
            type="button"
            className={`bringbtn ${mine.drinks ? 'on' : ''}`}
            aria-pressed={mine.drinks}
            onClick={() => onToggleBringing(night.id, 'drinks', !mine.drinks)}
          >
            {mine.drinks ? '✓ ' : ''}DRINKS
          </button>
        </div>
      )}
    </div>
  )
}
