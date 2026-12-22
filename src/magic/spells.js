// The spell cards. Rules for each are in RULINGS.md; their effects are in engine.js.
//
// `steps` lists what a player picks when casting, in order. Each step fills one parameter:
//   ownPiece / enemyPiece / anyPiece  a square holding such a piece
//   emptySquare                       a square with no piece (it may hold a mine)
//   square                            any square
//   snipeTarget                       an enemy pawn or a mine
//   adjacent                          a square next to the piece chosen in the previous step
//   grave                             one of your lost pieces (by id)
//   shapeType                         'p', 'b', 'n' or 'r'
// Promotion choices are asked for separately, only when a pawn actually promotes.

export const SPELLS = {
  teleport: {
    name: 'Teleport',
    power: 5,
    summary:
      'Move one of your pieces to any square. Landing on a piece destroys both. This is your move.',
    steps: [
      { param: 'from', kind: 'ownPiece', prompt: 'Choose a piece to teleport' },
      { param: 'to', kind: 'square', prompt: 'Choose where it lands' },
    ],
  },
  resurrection: {
    name: 'Resurrection',
    power: 5,
    summary: 'Bring back one of your lost pieces, on its last square or its starting square.',
    steps: [{ param: 'pieceId', kind: 'grave', prompt: 'Choose a piece to bring back' }],
  },
  backwardTaking: {
    name: 'Backward-taking pawns',
    power: 2,
    summary: 'For the rest of the game, your pawns can also capture diagonally backward.',
    steps: [],
  },
  queenKnight: {
    name: 'Queen-Knight',
    power: 2,
    summary: 'For the rest of the game, your queens can also move like knights.',
    steps: [],
  },
  freeze: {
    name: 'Freeze Piece',
    power: 3,
    summary: "One enemy piece can't move on your opponent's next turn.",
    steps: [{ param: 'target', kind: 'enemyPiece', prompt: 'Choose an enemy piece to freeze' }],
  },
  skipper: {
    name: 'Zugzwang skipper',
    power: 1,
    summary: "End your turn without moving. Not while you're in check.",
    steps: [],
  },
  earlyPromotion: {
    name: 'Early promotion',
    power: 2,
    summary: 'For the rest of the game, your pawns promote one rank early.',
    steps: [],
  },
  turnBack: {
    name: 'Turn Back Time',
    power: 5,
    summary: "Undo your opponent's whole last turn. Cast it first, then make your move.",
    steps: [],
  },
  twoInARow: {
    name: 'Two in a row',
    power: 4,
    summary: 'Make two moves this turn.',
    steps: [],
  },
  mindControl: {
    name: 'Mind control',
    power: 4,
    summary: "Move an enemy piece one square in any direction, then make your own move.",
    steps: [
      { param: 'target', kind: 'enemyPiece', prompt: 'Choose an enemy piece to move' },
      { param: 'to', kind: 'adjacent', prompt: 'Choose where it goes' },
    ],
  },
  offEdge: {
    name: 'Off the edge',
    power: 2,
    summary: 'Your next move may leave one edge of the board and come back on the other.',
    steps: [],
  },
  ghost: {
    name: 'Ghost',
    power: 3,
    summary: 'Your pieces can pass through one piece this turn.',
    steps: [{ param: 'target', kind: 'anyPiece', prompt: 'Choose a piece to turn into a ghost' }],
  },
  sniper: {
    name: 'Pawn and Mine Sniper',
    power: 3,
    summary: 'Destroy one enemy pawn or one mine.',
    steps: [{ param: 'target', kind: 'snipeTarget', prompt: 'Choose an enemy pawn or a mine' }],
  },
  landmine: {
    name: 'Magic Landmine',
    power: 2,
    summary: 'Place a mine on an empty square. Any piece that stops on it is destroyed.',
    steps: [{ param: 'target', kind: 'emptySquare', prompt: 'Choose a square for the mine' }],
  },
  block: {
    name: 'Block Opponent Spells',
    power: 4,
    summary: "Your opponent can't cast spells on their next turn (except Turn Back Time).",
    steps: [],
  },
  shapeshift: {
    name: 'Shapeshift',
    power: 4,
    summary: 'Permanently turn one of your pieces (not the king) into a pawn, bishop, knight or rook.',
    steps: [
      { param: 'target', kind: 'ownPiece', prompt: 'Choose a piece to shapeshift' },
      { param: 'into', kind: 'shapeType', prompt: 'Choose what it becomes' },
    ],
  },
  armor: {
    name: 'Magic Armor',
    power: 4,
    summary: "A piece can't be captured or targeted by spells until your next turn.",
    steps: [{ param: 'target', kind: 'anyPiece', prompt: 'Choose a piece to armor' }],
  },
  backwardWalking: {
    name: 'Backward-walking pawns',
    power: 2,
    summary: 'For the rest of the game, your pawns can also step one square back.',
    steps: [],
  },
  helloPawn: {
    name: 'Hello Pawn',
    power: 3,
    summary: 'Summon one of your pawns onto any empty square.',
    steps: [{ param: 'target', kind: 'emptySquare', prompt: 'Choose a square for the pawn' }],
  },
}

export const SPELL_IDS = Object.keys(SPELLS)

// Three random cards; duplicates are possible.
export function dealRandomHand(size = 3) {
  return Array.from({ length: size }, () => SPELL_IDS[Math.floor(Math.random() * SPELL_IDS.length)])
}
