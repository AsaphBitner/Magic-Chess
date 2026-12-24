// What players keep and earn when a game against another person ends. The amounts may change:
// change them here (and in the database function that will grant them for real).
//
// Each player's hand is dealt as [{ spell, source: 'inventory' | 'random' }]: up to three cards
// they picked from their inventory, and random cards for the rest. In every outcome a player keeps
// the unused cards they brought from their inventory. Beyond that:
//   win      keeps every unused card, random ones too, and earns ChessBucks by cards used
//   loss     may keep one unused random card of their choice; no ChessBucks
//   draw     may keep one unused random card of their choice; a few ChessBucks, less per card used
//   aborted  (and abandoned) nothing more
// A draw bought with Pay to Draw is a draw for cards, but the payer gives the opponent
// REWARDS.paidDraw plus the payer's own draw reward.

export const REWARDS = {
  win: [50, 40, 20, 5], // ChessBucks for a win, by the number of cards the winner used (0–3)
  flawlessWin: 70, // a win using no cards against an opponent who used all three
  draw: 5, // ChessBucks for a draw…
  drawCostPerCard: 1, // …minus this for each card the player used
  paidDraw: 1000, // what Pay to Draw costs, paid to the opponent (games against people only)
}

// Splits a player's dealt hand into what was used and what is left, by source. `endHand` is the
// list of spell ids still held. A leftover card that could be either goes to the inventory side.
export function unusedCards(startHand, endHand) {
  const left = [...endHand]
  const take = (spell) => {
    const i = left.indexOf(spell)
    if (i < 0) return false
    left.splice(i, 1)
    return true
  }
  const inventory = startHand.filter((c) => c.source === 'inventory' && take(c.spell)).map((c) => c.spell)
  const random = startHand.filter((c) => c.source === 'random' && take(c.spell)).map((c) => c.spell)
  return { inventory, random, used: Math.max(0, startHand.length - endHand.length) }
}

// 'win' | 'loss' | 'draw' | 'aborted' for `color`, from the game's result.
export function outcomeFor(result, color) {
  if (!result || result.reason === 'aborted' || result.reason === 'abandoned') return 'aborted'
  if (!result.winner) return 'draw'
  return result.winner === color ? 'win' : 'loss'
}

// What each side gets: { w, b }, each { outcome, used, chessbucks, keep: [spell], chooseOne: [spell] }.
// `keep` goes back to (or into) the inventory now; the player may add one card from `chooseOne`.
export function settleGame(result, startHands, endHands) {
  const cards = {
    w: unusedCards(startHands.w ?? [], endHands.w ?? []),
    b: unusedCards(startHands.b ?? [], endHands.b ?? []),
  }
  const settle = (color) => {
    const mine = cards[color]
    const theirs = cards[color === 'w' ? 'b' : 'w']
    const outcome = outcomeFor(result, color)
    let chessbucks = 0
    let keep = mine.inventory
    let chooseOne = []
    if (outcome === 'win') {
      keep = [...mine.inventory, ...mine.random]
      chessbucks = REWARDS.win[Math.min(mine.used, 3)]
      if (mine.used === 0 && theirs.used >= 3) chessbucks = REWARDS.flawlessWin
    } else if (outcome === 'loss') {
      chooseOne = mine.random
    } else if (outcome === 'draw') {
      chooseOne = mine.random
      chessbucks = Math.max(0, REWARDS.draw - REWARDS.drawCostPerCard * mine.used)
    }
    return { outcome, used: mine.used, chessbucks, keep, chooseOne: [...new Set(chooseOne)] }
  }
  const out = { w: settle('w'), b: settle('b') }
  if (result?.reason === 'paid draw' && out[result.by]) {
    const payer = out[result.by]
    const other = out[result.by === 'w' ? 'b' : 'w']
    other.chessbucks += payer.chessbucks + REWARDS.paidDraw
    payer.chessbucks = -REWARDS.paidDraw
  }
  return out
}
