import { useEffect, useState } from 'react'
import { BOT_LEVELS } from '../bot/levels'
import { TIME_CONTROLS } from '../clock'
import { GUEST, useGameStore } from '../store/useGameStore'
import './GameOverDialog.css' // shared dialog styles
import './NewGameDialog.css'

const COLORS = [
  { id: 'w', label: 'White' },
  { id: 'random', label: 'Random' },
  { id: 'b', label: 'Black' },
]

const CATEGORIES = [...new Set(TIME_CONTROLS.map((tc) => tc.category))]

const botPlayer = (level) => ({ type: 'bot', name: `Computer (${level.name})`, level: level.id })

// Choose an opponent — a friend on this device, or the computer at some level — and start.
function NewGameDialog({ onClose }) {
  const current = useGameStore((s) => s.players)
  const currentBot = current.w.type === 'bot' ? current.w : current.b.type === 'bot' ? current.b : null
  const [opponent, setOpponent] = useState(currentBot ? 'bot' : 'friend')
  const [levelId, setLevelId] = useState(currentBot?.level ?? 'casual')
  const [color, setColor] = useState(current.b.type === 'bot' || !currentBot ? 'w' : 'b')
  const [spells, setSpells] = useState(useGameStore.getState().spellsEnabled)
  const [timeControl, setTimeControl] = useState(useGameStore.getState().clock.control)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const start = () => {
    let players = { w: GUEST, b: GUEST }
    if (opponent === 'bot') {
      const bot = botPlayer(BOT_LEVELS.find((l) => l.id === levelId))
      const humanColor = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color
      players = humanColor === 'w' ? { w: GUEST, b: bot } : { w: bot, b: GUEST }
    }
    useGameStore.getState().newGame(players, { spells, timeControl })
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

        <h3>Spells</h3>
        <div className="choice-row" role="radiogroup" aria-label="Spells">
          <Choice selected={spells} onClick={() => setSpells(true)}>
            Magic Chess
            <span>Three random spell cards each</span>
          </Choice>
          <Choice selected={!spells} onClick={() => setSpells(false)}>
            Standard chess
            <span>No spells</span>
          </Choice>
        </div>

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
