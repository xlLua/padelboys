import { joinedPlayers } from '../lib/nights.js'
import PixelIcon from './PixelIcon.jsx'

const NOTHING_BROUGHT = { balls: false, drinks: false }

function whoBrings(night, players, item) {
  return joinedPlayers(night, players)
    .filter((p) => night.bringing?.get(p.id)?.[item])
    .map((p) => p.name)
}

// One status line: the icon is lit when it's covered, grey when it isn't.
function StatusLine({ icon, label, covered, text }) {
  return (
    <div className={`bringline ${covered ? 'on' : ''}`}>
      <PixelIcon name={icon} off={!covered} title={`${label}: ${covered ? 'yes' : 'no'}`} />
      <span className="lbl p2">{label}</span>
      <span className={covered ? 'who' : 'who none'}>{text}</span>
    </div>
  )
}

function BringLine({ icon, label, names }) {
  return (
    <StatusLine icon={icon} label={label} covered={names.length > 0} text={names.length ? names.join(' + ') : 'NOBODY YET'} />
  )
}

// Match logistics: whether the court is booked and who brings balls / drinks.
// The matches tab gets the controls (anyone flips the court, each joined
// player toggles their own items); the home card passes readOnly and only
// shows the three status icons.
export default function NightExtras({ night, players, me, readOnly = false, onToggleCourtBooked, onToggleBringing }) {
  const booked = night.court_booked === true
  const joined = me ? night.playerIds.has(me.id) : false
  const mine = (me && night.bringing?.get(me.id)) ?? NOTHING_BROUGHT
  const balls = whoBrings(night, players, 'balls')
  const drinks = whoBrings(night, players, 'drinks')

  // Home card: just the three icons, lit or greyed — the details and the
  // controls are on the matches tab.
  if (readOnly) {
    return (
      <div className="statusicons">
        <PixelIcon name="court" off={!booked} title={booked ? 'court booked' : 'court not booked yet'} />
        <PixelIcon name="ball" off={balls.length === 0} title={balls.length ? `balls: ${balls.join(', ')}` : 'nobody brings balls yet'} />
        <PixelIcon name="can" off={drinks.length === 0} title={drinks.length ? `drinks: ${drinks.join(', ')}` : 'nobody brings drinks yet'} />
      </div>
    )
  }

  return (
    <div className="extras">
      <button
        type="button"
        className={`lever ${booked ? 'on' : ''}`}
        aria-pressed={booked}
        onClick={() => onToggleCourtBooked(night.id, !booked)}
      >
        <span className="track"><span className="knob"></span></span>
        <PixelIcon name="court" off={!booked} />
        <span className="txt">
          {booked ? 'COURT BOOKED' : 'COURT NOT BOOKED'}
          <small>{booked ? 'all set — see you there' : 'tap once someone has booked it'}</small>
        </span>
      </button>

      <BringLine icon="ball" label="BALLS" names={balls} />
      <BringLine icon="can" label="DRINKS" names={drinks} />

      {joined && (
        <div className="bringrow">
          <span className="hint">I'LL BRING:</span>
          <button
            type="button"
            className={`bringbtn ${mine.balls ? 'on' : ''}`}
            aria-pressed={mine.balls}
            onClick={() => onToggleBringing(night.id, 'balls', !mine.balls)}
          >
            <PixelIcon name="ball" off={!mine.balls} />
            BALLS
          </button>
          <button
            type="button"
            className={`bringbtn ${mine.drinks ? 'on' : ''}`}
            aria-pressed={mine.drinks}
            onClick={() => onToggleBringing(night.id, 'drinks', !mine.drinks)}
          >
            <PixelIcon name="can" off={!mine.drinks} />
            DRINKS
          </button>
        </div>
      )}
    </div>
  )
}
