import { MAX_DECK, MAX_FULL_DECKS, clampDecks, clampSize } from '../decks'
import { SPELLS, SPELL_IDS } from '../magic/spells'

const MODES = [
  { id: 'custom', label: 'Choose cards', note: 'Pick any, the rest random' },
  { id: 'full', label: 'Full deck', note: `Every spell, once per deck` },
  { id: 'infinite', label: 'Infinite deck', note: 'All spells, never used up' },
]

const byName = (a, b) => SPELLS[a].name.localeCompare(SPELLS[b].name)
const SORTED_IDS = [...SPELL_IDS].sort(byName)

// Sets up one side's cards for a practice game against the computer: a number of cards (0–50),
// any of them picked by hand and the rest random, or one or more full decks, or the infinite deck.
// `forBot`: the computer's deck (its infinite deck means its king keeps coming back).
function DeckEditor({ deck, setDeck, forBot = false }) {
  const size = clampSize(deck.size)
  const picks = deck.picks.slice(0, size)
  const counts = {}
  for (const id of picks) counts[id] = (counts[id] ?? 0) + 1
  const setSize = (n) => {
    const next = clampSize(n)
    setDeck({ ...deck, size: next, picks: deck.picks.slice(0, next) })
  }
  const removeOne = (id) => {
    const i = picks.lastIndexOf(id)
    setDeck({ ...deck, picks: picks.filter((_, j) => j !== i) })
  }

  return (
    <div className="deck-editor">
      <div className="deck-modes" role="radiogroup">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={deck.mode === m.id}
            className={`choice${deck.mode === m.id ? ' selected' : ''}`}
            onClick={() => setDeck({ ...deck, mode: m.id })}
          >
            {m.label}
            <span>{m.note}</span>
          </button>
        ))}
      </div>

      {deck.mode === 'full' && (
        <div className="deck-size">
          <span>Decks</span>
          <button
            type="button"
            className="small-button"
            onClick={() => setDeck({ ...deck, decks: clampDecks((deck.decks ?? 1) - 1) })}
            disabled={clampDecks(deck.decks) <= 1}
            aria-label="One deck fewer"
          >
            −
          </button>
          <span className="deck-count" aria-label="Number of full decks">
            {clampDecks(deck.decks)}
          </span>
          <button
            type="button"
            className="small-button"
            onClick={() => setDeck({ ...deck, decks: clampDecks((deck.decks ?? 1) + 1) })}
            disabled={clampDecks(deck.decks) >= MAX_FULL_DECKS}
            aria-label="One deck more"
          >
            +
          </button>
          <span className="deck-summary">
            {clampDecks(deck.decks) * SPELL_IDS.length} cards · {clampDecks(deck.decks)} of each spell
          </span>
        </div>
      )}

      {deck.mode === 'infinite' && (
        <p className="time-note">
          All {SPELL_IDS.length} spells, and a card stays in hand after it is cast.
          {forBot && " The computer's king keeps coming back, so only checkmate (or a draw) ends the game."}
        </p>
      )}

      {deck.mode === 'custom' && (
        <>
          <div className="deck-size">
            <span>Cards</span>
            <button type="button" className="small-button" onClick={() => setSize(size - 1)} disabled={size <= 0} aria-label="One fewer">
              −
            </button>
            <input
              type="number"
              min={0}
              max={MAX_DECK}
              value={size}
              onChange={(e) => setSize(e.target.value)}
              aria-label="Number of cards"
            />
            <button type="button" className="small-button" onClick={() => setSize(size + 1)} disabled={size >= MAX_DECK} aria-label="One more">
              +
            </button>
            <span className="deck-summary">
              {size === 0
                ? 'No spells'
                : `${picks.length} picked · ${size - picks.length} random`}
            </span>
          </div>

          {picks.length > 0 && (
            <div className="deck-picked">
              {Object.keys(counts)
                .sort(byName)
                .map((id) => (
                  <button key={id} type="button" className="slot picked" title="Take one out" onClick={() => removeOne(id)}>
                    {SPELLS[id].name}
                    {counts[id] > 1 ? ` ×${counts[id]}` : ''} ✕
                  </button>
                ))}
              <button type="button" className="small-button" onClick={() => setDeck({ ...deck, picks: [] })}>
                Clear
              </button>
            </div>
          )}

          {size > 0 && (
            <div className="inventory-picks">
              {SORTED_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="small-button"
                  disabled={picks.length >= size}
                  title={SPELLS[id].summary}
                  onClick={() => setDeck({ ...deck, picks: [...picks, id] })}
                >
                  + {SPELLS[id].name}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default DeckEditor
