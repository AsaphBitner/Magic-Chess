// Chess clocks. A clock belongs to a whole turn (which in Magic Chess can hold spells and several
// moves): it runs while that player acts, and their bonus is added when their turn ends.
//
// White's clock starts with the game, and clocks pause during a 30-second window to undo a result
// (that window has its own countdown). Pure functions; the store keeps the state:
//   { control, remaining: { w, b } (ms), running: 'w' | 'b' | null, since: ms timestamp | null }

export const TIME_CONTROLS = [
  { id: '1+1', category: 'Bullet', minutes: 1, increment: 1 },
  { id: '1+0', category: 'Bullet', minutes: 1, increment: 0 },
  { id: '3+3', category: 'Blitz', minutes: 3, increment: 3 },
  { id: '3+0', category: 'Blitz', minutes: 3, increment: 0 },
  { id: '5+5', category: 'Blitz', minutes: 5, increment: 5 },
  { id: '5+0', category: 'Blitz', minutes: 5, increment: 0 },
  { id: '10+10', category: 'Rapid', minutes: 10, increment: 10 },
  { id: '10+0', category: 'Rapid', minutes: 10, increment: 0 },
  { id: '15+15', category: 'Rapid', minutes: 15, increment: 15 },
  { id: '15+0', category: 'Rapid', minutes: 15, increment: 0 },
  { id: '90+30', category: 'Classical', minutes: 90, increment: 30 },
  { id: 'unlimited', category: 'Unlimited', minutes: null, increment: 0 },
]

export const timeControlById = (id) => TIME_CONTROLS.find((tc) => tc.id === id) ?? TIME_CONTROLS.at(-1)
export const isTimed = (clock) => !!timeControlById(clock?.control).minutes

// "3 min + 2 sec", or "No clock".
export function describeTimeControl(id) {
  const tc = timeControlById(id)
  if (!tc.minutes) return 'No clock'
  return `${tc.minutes} min${tc.increment ? ` + ${tc.increment} sec` : ''}`
}

// A clock for a new game, with White's time already running.
export function newClock(control, now = Date.now()) {
  const tc = timeControlById(control)
  const ms = (tc.minutes ?? 0) * 60_000
  const running = tc.minutes ? 'w' : null
  return { control: tc.id, remaining: { w: ms, b: ms }, running, since: running ? now : null }
}

// Time left for `color` at time `now`.
export function timeLeft(clock, color, now = Date.now()) {
  const left = clock.remaining[color]
  return clock.running === color ? left - (now - clock.since) : left
}

// The clock after an action changed the game from `before` to `after`.
export function updateClock(clock, before, after, now = Date.now()) {
  if (!isTimed(clock)) return clock
  const remaining = { ...clock.remaining }
  if (clock.running) remaining[clock.running] -= now - clock.since
  // A turn ended: its player gets the bonus.
  if (after.turns.length > before.turns.length) {
    remaining[after.turns.at(-1).color] += timeControlById(clock.control).increment * 1000
  }
  const running = after.result || after.window ? null : after.turn
  return { ...clock, remaining, running, since: running ? now : null }
}

// Stops the clock for good, charging the running player up to `now`.
export function stopClock(clock, now = Date.now()) {
  if (!clock.running) return clock
  const remaining = { ...clock.remaining }
  remaining[clock.running] = Math.max(0, remaining[clock.running] - (now - clock.since))
  return { ...clock, remaining, running: null, since: null }
}

// "4:59", "1:02:30", and tenths under 20 seconds: "0:09.3".
export function formatClock(ms) {
  const t = Math.max(0, ms)
  const totalSeconds = Math.floor(t / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const pad = (n) => String(n).padStart(2, '0')
  if (h) return `${h}:${pad(m)}:${pad(s)}`
  if (t < 20_000) return `${m}:${pad(s)}.${Math.floor((t % 1000) / 100)}`
  return `${m}:${pad(s)}`
}
