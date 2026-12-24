import { useEffect, useMemo, useRef, useState } from 'react'
import 'flag-icons/css/flag-icons.min.css'
import { useGameLog } from '../store/useGameLog'
import { describeTimeControl } from '../clock'
import { SIDE, activeConditions } from '../magic/describe'
import { replayGame } from '../magic/replay'
import { SPELLS } from '../magic/spells'
import BoardView from './BoardView'
import './PastGames.css'

const TYPE_LABELS = { guest: 'Guest', bot: 'Bot', user: 'Player' }
const REASON_LABELS = {
  timeout: 'on time',
  'timeout vs insufficient material': 'time ran out, but no mate was possible',
  'king lost': 'king lost',
  'own king destroyed': 'destroyed own king',
}

// "White won · checkmate", "Draw · stalemate", "Aborted · no result".
function resultSummary(entry) {
  const result = entry.result
  if (entry.aborted || result?.reason === 'aborted') {
    const why = { idle: `${SIDE[result.by] ?? 'a player'} didn't move in time`, player: result.by ? `by ${SIDE[result.by]}` : null, left: 'new game started' }[result?.how]
    return why ? `Aborted (${why}) · no result` : 'Aborted · no result'
  }
  if (!result || result.reason === 'abandoned') return 'Abandoned'
  const reason = result.reason === 'paid draw' ? `paid for by ${SIDE[result.by]}` : (REASON_LABELS[result.reason] ?? result.reason)
  return result.winner ? `${SIDE[result.winner]} won · ${reason}` : `Draw · ${reason}`
}

function PlayerLabel({ player, color }) {
  const typeLabel = TYPE_LABELS[player?.type]
  return (
    <span className="past-player">
      <span className={`side-swatch ${color === 'w' ? 'white' : 'black'}`} title={SIDE[color]} />
      {player?.country && <span className={`fi fi-${player.country.toLowerCase()} flag`} title={player.country} />}
      <span className="past-player-name">{player?.name ?? 'Unknown'}</span>
      {typeLabel && player?.name !== typeLabel && <span className="player-type">{typeLabel}</span>}
    </span>
  )
}

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : ''

// Steps through one logged game, action by action.
function Replay({ entry }) {
  const { steps, complete } = useMemo(() => replayGame(entry), [entry])
  const [index, setIndex] = useState(steps.length - 1)
  const listRef = useRef(null)
  const last = steps.length - 1
  const step = steps[Math.min(index, last)]

  // Arrow keys step through the game.
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea, select')) return
      const go = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (go) setIndex((i) => Math.max(0, Math.min(last, i + go)))
      else if (e.key === 'Home') setIndex(0)
      else if (e.key === 'End') setIndex(last)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [last])

  // Keep the current step in view in the list.
  useEffect(() => {
    listRef.current?.querySelector('.current')?.scrollIntoView({ block: 'nearest' })
  }, [index])

  const flipped = entry.players?.w?.type === 'bot' && entry.players?.b?.type !== 'bot'
  const top = flipped ? 'w' : 'b'
  const bottom = flipped ? 'b' : 'w'
  const handNames = (color) => (entry.hands?.[color] ?? []).map((id) => SPELLS[id]?.name ?? id).join(', ')

  if (!steps.length) {
    return (
      <div className="replay">
        <p className="notice">
          This game was played before replays were added, so only its moves can be shown.
        </p>
        <p className="past-moves">{entry.moves?.length ? entry.moves.join(' ') : 'No moves.'}</p>
      </div>
    )
  }

  const conditions = activeConditions(step.state)

  return (
    <div className="replay">
      <div className="replay-board">
        <PlayerLabel player={entry.players?.[top]} color={top} />
        <BoardView game={step.state} flipped={flipped} marks={step.squares} />
        <PlayerLabel player={entry.players?.[bottom]} color={bottom} />
        <div className="replay-buttons">
          <button type="button" onClick={() => setIndex(0)} disabled={index === 0} aria-label="Start">⏮</button>
          <button type="button" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0} aria-label="Back">◀</button>
          <span className="replay-count">
            {index} / {last}
          </span>
          <button type="button" onClick={() => setIndex(Math.min(last, index + 1))} disabled={index >= last} aria-label="Forward">▶</button>
          <button type="button" onClick={() => setIndex(last)} disabled={index >= last} aria-label="End">⏭</button>
        </div>
        {!complete && (
          <p className="notice">The rest of this game can't be replayed under the current rules.</p>
        )}
      </div>

      <div className="replay-side">
        <section className="replay-panel">
          <h3>Steps</h3>
          <ol ref={listRef} className="replay-steps">
            {steps.map((s, i) => (
              <li key={i}>
                <button
                  type="button"
                  className={`${i === index ? 'current' : ''} step-${s.kind}`}
                  onClick={() => setIndex(i)}
                >
                  {s.kind === 'start' ? (
                    s.text
                  ) : (
                    <>
                      <span className="step-number">{s.fullmove}.</span> {SIDE[s.color]}
                      {s.kind === 'cast' ? ' cast ' : ': '}
                      {s.text}
                    </>
                  )}
                </button>
              </li>
            ))}
          </ol>
          <p className="replay-result">{resultSummary(entry)}</p>
        </section>

        <section className="replay-panel">
          <h3>In play here</h3>
          {conditions.length ? (
            <ul className="replay-conditions">
              {conditions.map((c, i) => (
                <li key={i}>{c.text}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">Nothing.</p>
          )}
        </section>

        {(entry.hands?.w?.length > 0 || entry.hands?.b?.length > 0) && (
          <section className="replay-panel">
            <h3>Cards dealt</h3>
            <p>White: {handNames('w') || 'none'}</p>
            <p>Black: {handNames('b') || 'none'}</p>
          </section>
        )}
      </div>
    </div>
  )
}

// Every game played in this browser, newest first, and a replay of the one picked.
function PastGames({ onClose }) {
  const games = useGameLog((s) => s.games)
  const newestFirst = useMemo(() => [...games].reverse(), [games])
  const [openId, setOpenId] = useState(null)
  const open = newestFirst.find((g) => g.id === openId)

  return (
    <div className="past-games">
      <div className="past-header">
        <h2>{open ? 'Replay' : 'Past games'}</h2>
        {open && (
          <button type="button" className="big-button" onClick={() => setOpenId(null)}>
            All games
          </button>
        )}
        <button type="button" className="big-button" onClick={onClose}>
          Back to the board
        </button>
      </div>

      {open ? (
        <>
          <p className="past-meta">
            {formatDate(open.startedAt)} · {describeTimeControl(open.timeControl)} · {resultSummary(open)}
          </p>
          <Replay key={open.id} entry={open} />
        </>
      ) : newestFirst.length === 0 ? (
        <p className="muted">No games yet. Finished, abandoned and aborted games will appear here.</p>
      ) : (
        <ul className="past-list">
          {newestFirst.map((g) => (
            <li key={g.id}>
              <button type="button" onClick={() => setOpenId(g.id)}>
                <span className="past-players">
                  <PlayerLabel player={g.players?.w} color="w" />
                  <span className="vs">vs</span>
                  <PlayerLabel player={g.players?.b} color="b" />
                </span>
                <span className={`past-result${g.aborted || g.result?.reason === 'aborted' ? ' aborted' : ''}`}>
                  {resultSummary(g)}
                </span>
                <span className="past-details">
                  {formatDate(g.startedAt)} · {describeTimeControl(g.timeControl)} ·{' '}
                  {g.moves?.length ?? 0} {g.moves?.length === 1 ? 'move' : 'moves'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PastGames
