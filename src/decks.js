// Spell card decks for practice games against the computer, where nothing is won or kept.
//
// A deck setup: { mode: 'custom' | 'full' | 'infinite', size, picks: [spellId], decks }
//   custom    `size` cards (0–50): the `picks`, then random cards for the slots left
//   full      every spell `decks` times (1–5)
//   infinite  every spell, and a card cast is never used up

import { SPELL_IDS, dealRandomHand } from './magic/spells.js'

export const MAX_DECK = 50
export const MAX_FULL_DECKS = 5
export const DEFAULT_DECK = { mode: 'custom', size: 3, picks: [], decks: 1 }

export const clampSize = (n) => Math.max(0, Math.min(MAX_DECK, Math.round(Number(n) || 0)))
export const clampDecks = (n) => Math.max(1, Math.min(MAX_FULL_DECKS, Math.round(Number(n) || 1)))

// The cards a setup deals: { cards: [spellId], infinite }.
export function buildDeck(deck = DEFAULT_DECK) {
  if (deck.mode === 'infinite') return { cards: [...SPELL_IDS], infinite: true }
  if (deck.mode === 'full') {
    return { cards: Array.from({ length: clampDecks(deck.decks) }, () => SPELL_IDS).flat(), infinite: false }
  }
  const size = clampSize(deck.size)
  const picks = (deck.picks ?? []).filter((id) => SPELL_IDS.includes(id)).slice(0, size)
  return { cards: [...picks, ...dealRandomHand(size - picks.length)], infinite: false }
}

// "3 cards", "Full deck", "Infinite deck".
export function describeDeck(deck) {
  if (deck.mode === 'full') {
    const n = clampDecks(deck.decks)
    return n === 1 ? 'Full deck' : `${n} full decks`
  }
  if (deck.mode === 'infinite') return 'Infinite deck'
  const size = clampSize(deck.size)
  return `${size} card${size === 1 ? '' : 's'}`
}
