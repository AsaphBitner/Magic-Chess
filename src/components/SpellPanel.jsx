import { useEffect, useMemo, useRef, useState } from 'react'
import { activeConditions } from '../magic/describe'
import { isCastable } from '../magic/engine'
import { SPELLS } from '../magic/spells'
import { SIDE_NAMES, useGameStore } from '../store/useGameStore'
import { REWARDS } from '../rewards'
import { formatCurrency } from '../currency'
import './SpellPanel.css'

// Pay to Draw ends the game at once and, against a person, costs ChessBucks: ask first.
function confirmPaidDraw(players) {
  const vsBot = players.w.type === 'bot' || players.b.type === 'bot'
  return window.confirm(
    vsBot
      ? 'Cast Pay to Draw and end the game in a draw?'
      : `Cast Pay to Draw? The game ends in a draw at once, and you pay your opponent ${formatCurrency(REWARDS.paidDraw)} plus your draw reward.`
  )
}

const HIDDEN_SHOWN = 3 // face-down cards drawn before the rest are summed up as "+ n more"

const ICONS = { freeze: '❄', armor: '🛡', ghost: '👻', mine: '💣', block: '⛔', lasting: '✦', turn: '⏱' }

// Spell cards, what is in play, and every spell cast so far.
//
// Each player sees how many cards the other holds, never which. Against a bot, your own cards are
// always face up. When two people share the screen, both hands stay face down; the player whose
// turn it is can show theirs while the other looks away.
function SpellPanel() {
  const game = useGameStore((s) => s.game)
  const gameId = useGameStore((s) => s.gameId)
  const players = useGameStore((s) => s.players)
  const targeting = useGameStore((s) => s.targeting)
  const castLog = useGameStore((s) => s.castLog)
  const startTargeting = useGameStore((s) => s.startTargeting)
  const actor = game.window ? game.window.player : game.turn
  const actorIsHuman = players[actor].type !== 'bot'
  const live = !game.result && actorIsHuman && !targeting

  // Which hand the player at the screen may see: on a shared screen, only the side to move, and
  // only after they choose to show it. It hides again whenever the turn changes.
  const humans = ['w', 'b'].filter((c) => players[c].type !== 'bot')
  const shared = humans.length === 2
  const turnKey = `${gameId}:${game.turns.length}:${actor}:${!!game.window}`
  const [revealedKey, setRevealedKey] = useState(null)
  const revealed = revealedKey === turnKey || !!targeting
  const faceUp = (color) => {
    if (game.result) return true // the game is over: show what was left
    if (humans.length === 0) return true // watching two bots
    if (!shared) return players[color].type !== 'bot'
    return color === actor && revealed
  }

  const castable = useMemo(() => {
    if (!live) return {}
    const result = {}
    for (const id of new Set(game.hands[actor])) result[id] = isCastable(game, id)
    return result
  }, [game, actor, live])

  const conditions = useMemo(() => activeConditions(game), [game])

  return (
    <section className="spell-panel" aria-label="Spells">
      <h2>Spells</h2>
      {['w', 'b'].map((color) => {
        const hand = game.hands[color]
        const up = faceUp(color)
        const infinite = !!game.infinite?.[color]
        // Identical cards are shown once, with how many there are.
        const groups = []
        for (const id of hand) {
          const g = groups.find((x) => x.id === id)
          if (g) g.count += 1
          else groups.push({ id, count: 1 })
        }
        const canReveal = shared && color === actor && !game.result && hand.length > 0
        return (
          <div key={color} className={`hand${color === actor && !game.result ? ' active' : ''}`}>
            <h3>
              {SIDE_NAMES[color]}
              <span className="count">
                {infinite ? '∞ never used up · ' : ''}
                {hand.length ? `${hand.length} card${hand.length > 1 ? 's' : ''}` : 'no cards'}
              </span>
            </h3>
            <div className={`cards${up && groups.length > 4 ? ' compact' : ''}`}>
              {up &&
                groups.map(({ id, count }, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`card${targeting?.spell === id && color === actor ? ' aiming' : ''}`}
                    disabled={color !== actor || !castable[id]}
                    title={
                      id === 'payToDraw' && game.paidDraw?.[color] !== undefined && game.paidDraw[color] !== true
                        ? game.paidDraw[color]
                        : SPELLS[id].summary
                    }
                    onClick={() => {
                      if (id === 'payToDraw' && !confirmPaidDraw(players)) return
                      startTargeting(id)
                    }}
                  >
                    <span className="card-name">
                      {SPELLS[id].name}
                      {count > 1 && <span className="card-count"> ×{count}</span>}
                    </span>
                    <span className="card-power" aria-label={`Power ${SPELLS[id].power}`}>
                      {'●'.repeat(SPELLS[id].power)}
                    </span>
                    <span className="card-summary">{SPELLS[id].summary}</span>
                  </button>
                ))}
              {!up &&
                hand
                  .slice(0, HIDDEN_SHOWN)
                  .map((_, i) => <div key={i} className="card back" aria-label="Hidden card" />)}
              {!up && hand.length > HIDDEN_SHOWN && (
                <p className="more-cards">+ {hand.length - HIDDEN_SHOWN} more</p>
              )}
            </div>
            {canReveal && !targeting && (
              <button
                type="button"
                className="small-button reveal"
                onClick={() => setRevealedKey(revealed ? null : turnKey)}
              >
                {revealed ? 'Hide my cards' : `Show ${SIDE_NAMES[color]}'s cards`}
              </button>
            )}
          </div>
        )
      })}

      <div className="in-play">
        <h3>In play</h3>
        {conditions.length === 0 ? (
          <p className="empty">No spell effects</p>
        ) : (
          <ul>
            {conditions.map((c, i) => (
              <li key={i} className={`effect-${c.kind}`}>
                <span className="icon" aria-hidden="true">
                  {ICONS[c.kind]}
                </span>
                {c.text}
              </li>
            ))}
          </ul>
        )}
      </div>

      <CastLog log={castLog} />
    </section>
  )
}

// Every spell cast this game, newest at the bottom.
function CastLog({ log }) {
  const listRef = useRef(null)
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [log.length])
  return (
    <div className="cast-log">
      <h3>Spells cast</h3>
      {log.length === 0 ? (
        <p className="empty">None yet</p>
      ) : (
        <ol ref={listRef}>
          {log.map((entry, i) => (
            <li key={i} className={i === log.length - 1 ? 'latest' : ''}>
              <span className="when">
                {entry.number}. {SIDE_NAMES[entry.color]}
              </span>
              {entry.text}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export default SpellPanel
