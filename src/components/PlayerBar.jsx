import 'flag-icons/css/flag-icons.min.css'
import { useGameStore } from '../store/useGameStore'
import Clock from './Clock'
import './PlayerBar.css'

const TYPE_LABELS = { guest: 'Guest', bot: 'Bot', user: null }
const SIDE_NAMES = { w: 'White', b: 'Black' }

// The name, flag and side of one player. `country` is an ISO 3166 code such as 'IL'.
function PlayerBar({ color }) {
  const player = useGameStore((s) => s.players[color])
  const toMove = useGameStore((s) => s.game.turn === color && !s.game.result)
  const typeLabel = TYPE_LABELS[player.type]

  return (
    <div className={`player-bar${toMove ? ' to-move' : ''}`}>
      <span className={`side-swatch ${color === 'w' ? 'white' : 'black'}`} title={SIDE_NAMES[color]} />
      {player.country && (
        <span className={`fi fi-${player.country.toLowerCase()} flag`} title={player.country} />
      )}
      <span className="player-name">{player.name}</span>
      {typeLabel && player.name !== typeLabel && <span className="player-type">{typeLabel}</span>}
      {toMove && (
        <span className="to-move-label">{player.type === 'bot' ? 'thinking…' : 'to move'}</span>
      )}
      <Clock color={color} />
    </div>
  )
}

export default PlayerBar
