import { useState } from 'react'
import { useGameStore } from '../store/useGameStore'
import { CURRENCY, formatCurrency } from '../currency'
import { SPELLS } from '../magic/spells'
import './GameOverDialog.css'

const COLOR_NAMES = { w: 'White', b: 'Black' }
const REASONS = {
  checkmate: 'By checkmate.',
  'king lost': 'The losing king was captured or destroyed.',
  'own king destroyed': 'The losing side destroyed its own king.',
  'king resurrected': 'Both kings were destroyed, and only one came back.',
  'both kings destroyed': 'Both kings were destroyed.',
  stalemate: 'By stalemate.',
  'insufficient material': 'Neither side can checkmate.',
  'threefold repetition': 'By threefold repetition.',
  'the fifty-move rule': 'By the fifty-move rule.',
  timeout: 'On time.',
  resignation: 'By resignation.',
  'timeout vs insufficient material': "Time ran out, but the other side couldn't checkmate.",
}

// Why an aborted game ended. It counts for neither player.
function abortText(result) {
  const who = COLOR_NAMES[result.by]
  const why =
    result.how === 'idle'
      ? `${who ?? 'A player'} didn't make a first move within a minute.`
      : who
        ? `${who} aborted the game.`
        : 'The game was aborted.'
  return `${why} It doesn't count for either player.`
}

const cardNames = (spells) => spells.map((id) => SPELLS[id]?.name ?? id).join(', ')

// What one account kept and earned, and its choice of one random card after a loss or a draw.
function Rewards({ color, name, settlement }) {
  const keepRandomCard = useGameStore((s) => s.keepRandomCard)
  const { chessbucks, keep, chooseOne, chosen } = settlement
  return (
    <div className="rewards">
      <strong>
        {name} ({COLOR_NAMES[color]})
      </strong>
      <span>
        {chessbucks > 0 ? `+${formatCurrency(chessbucks)}` : chessbucks < 0 ? `−${formatCurrency(-chessbucks)}` : `No ${CURRENCY.name}`}
      </span>
      <span>{keep.length ? `Keeps ${cardNames(keep)}` : 'No cards kept'}</span>
      {chosen === null && (
        <div className="keep-one">
          <span>Keep one unused random card:</span>
          {chooseOne.map((spell) => (
            <button key={spell} type="button" className="small-button" onClick={() => keepRandomCard(color, spell)}>
              {SPELLS[spell]?.name ?? spell}
            </button>
          ))}
          <button type="button" className="small-button" onClick={() => keepRandomCard(color, null)}>
            None
          </button>
        </div>
      )}
      {chosen && chosen !== 'none' && <span>Also keeps {SPELLS[chosen]?.name ?? chosen}</span>}
    </div>
  )
}

// `onPlayAgain` starts the next game (the app may first ask accounts to pick cards).
function GameOverDialog({ onPlayAgain }) {
  const result = useGameStore((s) => s.game.result)
  const gameId = useGameStore((s) => s.gameId)
  const settlement = useGameStore((s) => s.settlement)
  const players = useGameStore((s) => s.players)
  // Which finished game was closed, so a new one still pops up.
  const [closedAt, setClosedAt] = useState(null)

  if (!result || closedAt === gameId) return null
  const choosing = ['w', 'b'].some((c) => settlement?.[c]?.chosen === null)

  const title =
    result.reason === 'aborted' ? 'Game aborted' : result.winner ? `${COLOR_NAMES[result.winner]} wins!` : 'Draw!'
  const detail =
    result.reason === 'aborted'
      ? abortText(result)
      : result.reason === 'paid draw'
        ? `${COLOR_NAMES[result.by]} cast Pay to Draw.`
        : (REASONS[result.reason] ?? `By ${result.reason}.`)

  return (
    <div className="dialog-backdrop">
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="game-over-title">
        <h2 id="game-over-title">{title}</h2>
        <p>{detail}</p>
        {['w', 'b'].map(
          (color) =>
            settlement?.[color] && (
              <Rewards key={color} color={color} name={players[color].name} settlement={settlement[color]} />
            )
        )}
        {choosing && <p className="choose-first">Choose which card to keep before the next game.</p>}
        <div className="dialog-buttons">
          <button type="button" className="big-button" onClick={onPlayAgain} disabled={choosing}>
            Play again
          </button>
          <button type="button" className="big-button" onClick={() => setClosedAt(gameId)}>
            View board
          </button>
        </div>
      </div>
    </div>
  )
}

export default GameOverDialog
