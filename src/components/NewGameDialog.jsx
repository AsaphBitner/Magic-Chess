import { useEffect, useState } from 'react'
import { BOT_LEVELS } from '../bot/levels'
import { TIME_CONTROLS } from '../clock'
import { GUEST, useGameStore } from '../store/useGameStore'
import { accountPlayer, useAccounts } from '../store/useAccounts'
import { SPELLS } from '../magic/spells'
import { CreateAccountForm } from './TestAccounts'
import DeckEditor from './DeckEditor'
import { DEFAULT_DECK, describeDeck } from '../decks'
import './GameOverDialog.css' // shared dialog styles
import './NewGameDialog.css'

const COLORS = [
  { id: 'w', label: 'White' },
  { id: 'random', label: 'Random' },
  { id: 'b', label: 'Black' },
]

const CATEGORIES = [...new Set(TIME_CONTROLS.map((tc) => tc.category))]

const botPlayer = (level) => ({
  type: 'bot',
  name: `Computer (${level.name})`,
  level: level.id,
})

// Choose an opponent — a friend on this device, or the computer at some level — and start.
function NewGameDialog({ onClose }) {
  const current = useGameStore((s) => s.players)
  const currentBot = current.w.type === 'bot' ? current.w : current.b.type === 'bot' ? current.b : null
  const [opponent, setOpponent] = useState(currentBot ? 'bot' : 'friend')
  const [levelId, setLevelId] = useState(currentBot?.level ?? 'casual')
  const [color, setColor] = useState(current.b.type === 'bot' || !currentBot ? 'w' : 'b')
  const [spells, setSpells] = useState(useGameStore.getState().spellsEnabled)
  const [timeControl, setTimeControl] = useState(useGameStore.getState().clock.control)
  // Who plays each side: 'guest' or a test account's id. Against the computer only `who.w` is used,
  // for the human.
  const accounts = useAccounts((s) => s.accounts)
  const known = (p) => (p?.accountId && accounts.some((a) => a.id === p.accountId) ? p.accountId : 'guest')
  const [who, setWho] = useState(() => {
    if (!currentBot) return { w: known(current.w), b: known(current.b) }
    return {
      w: known(current.w.type === 'bot' ? current.b : current.w),
      b: 'guest',
    }
  })
  const [picks, setPicks] = useState({ w: [], b: [] }) // cards each account takes from its inventory
  const [creatingFor, setCreatingFor] = useState(null) // the side a new test account is being made for
  const accountOf = (id) => accounts.find((a) => a.id === id) ?? null
  const choosePlayer = (color, id) => {
    if (id === 'new') return setCreatingFor(color)
    setWho((w) => ({ ...w, [color]: id }))
    setPicks((p) => ({ ...p, [color]: [] }))
  }
  const playerFor = (id) => (accountOf(id) ? accountPlayer(accountOf(id)) : GUEST)

  // Practice decks against the computer. The computer's matches yours (with its own random cards)
  // unless set separately.
  const savedDecks = useGameStore.getState().deckSetup
  const [playerDeck, setPlayerDeck] = useState(savedDecks?.player ?? DEFAULT_DECK)
  const [botSame, setBotSame] = useState(savedDecks?.botSame ?? true)
  const [botDeck, setBotDeck] = useState(savedDecks?.bot ?? DEFAULT_DECK)
  const effectiveBotDeck = botSame ? { ...playerDeck, picks: [] } : botDeck

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const start = () => {
    let players = { w: playerFor(who.w), b: playerFor(who.b) }
    if (opponent === 'bot') {
      const bot = botPlayer(BOT_LEVELS.find((l) => l.id === levelId))
      const humanColor = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color
      const human = playerFor(who.w)
      players = humanColor === 'w' ? { w: human, b: bot } : { w: bot, b: human }
      const decks = humanColor === 'w' ? { w: playerDeck, b: effectiveBotDeck } : { w: effectiveBotDeck, b: playerDeck }
      useGameStore.getState().setDeckSetup({ player: playerDeck, bot: botDeck, botSame })
      const anyCards = [playerDeck, effectiveBotDeck].some((d) => d.mode !== 'custom' || d.size > 0)
      useGameStore.getState().newGame(players, { spells: anyCards, timeControl, decks })
      onClose()
      return
    }
    useGameStore.getState().newGame(players, { spells, timeControl, picks })
    onClose()
  }

  return (
    <div className="dialog-backdrop" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog new-game" role="dialog" aria-modal="true" aria-labelledby="new-game-title">
        <h2 id="new-game-title">New game</h2>

        <div className="choice-row" role="radiogroup" aria-label="Opponent">
          <Choice selected={opponent === 'friend'} onClick={() => setOpponent('friend')}>
            Friend on this device
          </Choice>
          <Choice selected={opponent === 'bot'} onClick={() => setOpponent('bot')}>
            Computer
          </Choice>
        </div>

        <h3>{opponent === 'bot' ? 'You play as' : 'Players'}</h3>
        {(opponent === 'bot' ? ['w'] : ['w', 'b']).map((side) => (
          <div key={side} className="player-row">
            {opponent !== 'bot' && <span className="player-side">{side === 'w' ? 'White' : 'Black'}</span>}
            <select
              value={who[side]}
              onChange={(e) => choosePlayer(side, e.target.value)}
              aria-label={opponent === 'bot' ? 'You play as' : `${side === 'w' ? 'White' : 'Black'} player`}
            >
              <option value="guest">Guest</option>
              {accounts
                .filter((a) => opponent === 'bot' || a.id !== who[side === 'w' ? 'b' : 'w'])
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.username}
                  </option>
                ))}
              <option value="new">New test account…</option>
            </select>
          </div>
        ))}
        {creatingFor && (
          <CreateAccountForm
            onCreated={(a) => {
              choosePlayer(creatingFor, a.id)
              setCreatingFor(null)
            }}
            onCancel={() => setCreatingFor(null)}
          />
        )}

        {opponent === 'bot' ? (
          <>
            <h3>Your cards</h3>
            <p className="time-note">Practice games: nothing is won or kept, so take any cards you like.</p>
            <DeckEditor deck={playerDeck} setDeck={setPlayerDeck} />
            <h3>Computer's cards</h3>
            <label className="same-deck">
              <input type="checkbox" checked={botSame} onChange={(e) => setBotSame(e.target.checked)} />
              Same as yours ({describeDeck(playerDeck)}
              {playerDeck.mode === 'custom' && playerDeck.size > 0 ? ', random cards' : ''})
            </label>
            {botSame && playerDeck.mode === 'infinite' && (
              <p className="time-note">
                The computer's king keeps coming back, so only checkmate (or a draw) ends the game.
              </p>
            )}
            {!botSame && <DeckEditor deck={botDeck} setDeck={setBotDeck} forBot />}
          </>
        ) : (
          <>
            <h3>Spells</h3>
            <div className="choice-row" role="radiogroup" aria-label="Spells">
              <Choice selected={spells} onClick={() => setSpells(true)}>
                Magic Chess
                <span>Three spell cards each</span>
              </Choice>
              <Choice selected={!spells} onClick={() => setSpells(false)}>
                Standard chess
                <span>No spells</span>
              </Choice>
            </div>
          </>
        )}

        {spells &&
          opponent !== 'bot' &&
          ['w', 'b'].map(
            (side) =>
              accountOf(who[side]) && (
                <CardPicker
                  key={side}
                  account={accountOf(who[side])}
                  picks={picks[side]}
                  setPicks={(next) => setPicks((p) => ({ ...p, [side]: next }))}
                />
              )
          )}

        <h3>Time</h3>
        <div className="time-grid" role="radiogroup" aria-label="Time">
          {CATEGORIES.map((category) => (
            <div key={category} className="time-row">
              <span className="time-category">{category}</span>
              {TIME_CONTROLS.filter((tc) => tc.category === category).map((tc) => (
                <Choice key={tc.id} selected={timeControl === tc.id} onClick={() => setTimeControl(tc.id)}>
                  {tc.minutes ? tc.id : 'No clock'}
                </Choice>
              ))}
            </div>
          ))}
        </div>
        <p className="time-note">Minutes each + seconds added when your turn ends.</p>

        {opponent === 'bot' && (
          <>
            <h3>Difficulty</h3>
            <div className="level-grid" role="radiogroup" aria-label="Difficulty">
              {BOT_LEVELS.map((level) => (
                <Choice key={level.id} selected={levelId === level.id} onClick={() => setLevelId(level.id)}>
                  <strong>{level.name}</strong>
                  <span>{level.description}</span>
                </Choice>
              ))}
            </div>

            <h3>You play</h3>
            <div className="choice-row" role="radiogroup" aria-label="Your color">
              {COLORS.map((c) => (
                <Choice key={c.id} selected={color === c.id} onClick={() => setColor(c.id)}>
                  {c.label}
                </Choice>
              ))}
            </div>
          </>
        )}

        <div className="dialog-buttons">
          <button type="button" className="big-button primary" onClick={start}>
            Start game
          </button>
          <button type="button" className="big-button" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

// Up to three cards from an account's inventory; empty slots are dealt at random.
function CardPicker({ account, picks, setPicks }) {
  const left = { ...account.inventory }
  for (const spell of picks) left[spell] -= 1
  const available = Object.entries(left)
    .filter(([, n]) => n > 0)
    .sort(([a], [b]) => SPELLS[a].name.localeCompare(SPELLS[b].name))
  const slots = [0, 1, 2].map((i) => picks[i] ?? null)

  return (
    <div className="card-picker">
      <h4>{account.username}'s cards</h4>
      <div className="slots">
        {slots.map((spell, i) =>
          spell ? (
            <button
              key={i}
              type="button"
              className="slot picked"
              title="Put back"
              onClick={() => setPicks(picks.filter((_, j) => j !== i))}
            >
              {SPELLS[spell].name} ✕
            </button>
          ) : (
            <span key={i} className="slot">
              Random
            </span>
          )
        )}
      </div>
      {available.length === 0 ? (
        <p className="time-note">
          {picks.length
            ? 'No more cards in the inventory.'
            : 'No cards in the inventory yet: all three will be random.'}
        </p>
      ) : (
        <div className="inventory-picks">
          {available.map(([spell, n]) => (
            <button
              key={spell}
              type="button"
              className="small-button"
              disabled={picks.length >= 3}
              title={SPELLS[spell].summary}
              onClick={() => setPicks([...picks, spell])}
            >
              {SPELLS[spell].name}
              {n > 1 ? ` ×${n}` : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Choice({ selected, onClick, children }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      className={`choice${selected ? ' selected' : ''}`}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

export default NewGameDialog
