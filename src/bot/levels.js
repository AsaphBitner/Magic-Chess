// Bot difficulty levels. `options` are Stockfish UCI options; `search` is the UCI `go` argument.
// The lowest levels use Stockfish's Skill Level (it plays deliberately weaker moves) with a shallow
// search; the rest use UCI_Elo, which Stockfish calibrates against engine ratings — so the
// ratings shown are rough guides, not human ratings.
//
// `spells` sets how the bot uses spell cards: `chance` of considering a spell on a turn, `smart`
// (weigh options; otherwise cast something at random), `minGain` (in pawns) a spell must win to
// be worth a card, `setup` (chance of casting a spell with no immediate gain) and `noise`.
export const BOT_LEVELS = [
  {
    id: 'beginner',
    spells: { chance: 0.15, smart: false },
    name: 'Beginner',
    description: 'Just learning the moves',
    options: { 'Skill Level': 0 },
    search: 'depth 1',
  },
  {
    id: 'casual',
    spells: { chance: 0.4, smart: true, minGain: 3, setup: 0.04, noise: 1.5 },
    name: 'Casual',
    description: 'Knows the basics, blunders often',
    options: { 'Skill Level': 4 },
    search: 'depth 3',
  },
  {
    id: 'club',
    spells: { chance: 0.7, smart: true, minGain: 2, setup: 0.05, noise: 0.8 },
    name: 'Club',
    description: 'Rated about 1400',
    options: { UCI_LimitStrength: true, UCI_Elo: 1400 },
    search: 'movetime 400',
  },
  {
    id: 'strong',
    spells: { chance: 1, smart: true, minGain: 1.6, setup: 0.05, noise: 0.4 },
    name: 'Strong',
    description: 'Rated about 1800',
    options: { UCI_LimitStrength: true, UCI_Elo: 1800 },
    search: 'movetime 600',
  },
  {
    id: 'expert',
    spells: { chance: 1, smart: true, minGain: 1.3, setup: 0.04, noise: 0.2 },
    name: 'Expert',
    description: 'Rated about 2300',
    options: { UCI_LimitStrength: true, UCI_Elo: 2300 },
    search: 'movetime 800',
  },
  {
    id: 'master',
    spells: { chance: 1, smart: true, minGain: 1.1, setup: 0.03, noise: 0 },
    name: 'Master',
    description: 'Full strength — beyond any human',
    options: {},
    search: 'movetime 1200',
  },
]

export const levelById = (id) => BOT_LEVELS.find((l) => l.id === id) ?? BOT_LEVELS[2]
