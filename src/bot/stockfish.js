// Talks to Stockfish over the UCI text protocol. The engine (GPL-3.0) runs in a Web Worker from
// public/stockfish/, put there by scripts/copy-stockfish.mjs. Searches run one at a time.

const ENGINE_URL = `${import.meta.env.BASE_URL}stockfish/stockfish-19-lite-single.js`

// Every setting a level may change, at Stockfish's defaults, so one level never leaks into the next.
const DEFAULT_OPTIONS = { 'Skill Level': 20, UCI_LimitStrength: false, UCI_Elo: 1320 }

let worker = null
let ready = null // resolves once the engine answers 'uciok' and 'readyok'
let queue = Promise.resolve()
const listeners = new Set()

const send = (command) => worker.postMessage(command)

// Resolves with the first engine line starting with `prefix` after `trigger` runs.
function waitFor(prefix, trigger) {
  return new Promise((resolve) => {
    const listener = (line) => {
      if (!line.startsWith(prefix)) return
      listeners.delete(listener)
      resolve(line)
    }
    listeners.add(listener)
    trigger()
  })
}

function start() {
  if (ready) return ready
  ready = new Promise((resolve, reject) => {
    worker = new Worker(ENGINE_URL)
    worker.onmessage = (e) => {
      for (const listener of [...listeners]) listener(String(e.data))
    }
    worker.onerror = (e) => {
      e.preventDefault?.()
      worker.terminate()
      ready = null // let the next request try again
      reject(new Error('The chess engine failed to load.'))
    }
    waitFor('uciok', () => send('uci'))
      .then(() => waitFor('readyok', () => send('isready')))
      .then(resolve)
  })
  return ready
}

// 'e7e8q' → { from, to, promotion } in board coordinates (row 0 = rank 8).
function parseUci(uci) {
  const square = (s) => ({ row: 8 - Number(s[1]), col: s.charCodeAt(0) - 97 })
  return { from: square(uci.slice(0, 2)), to: square(uci.slice(2, 4)), promotion: uci[4] ?? 'q' }
}

// Stockfish's chosen move for the position `fen` at `level`, or null if it has none.
// `searchmoves` (UCI strings) limits it to those moves — the ones Magic Chess allows.
// `maxMs` caps a timed search, for when the bot's clock is running low.
export function bestMove(fen, level, searchmoves = [], maxMs = null) {
  const search = async () => {
    await start()
    for (const [name, value] of Object.entries({ ...DEFAULT_OPTIONS, ...level.options })) {
      send(`setoption name ${name} value ${value}`)
    }
    send(`position fen ${fen}`)
    const only = searchmoves.length ? ` searchmoves ${searchmoves.join(' ')}` : ''
    const timed = level.search.match(/^movetime (\d+)$/)
    const go = timed && maxMs ? `movetime ${Math.max(30, Math.min(Number(timed[1]), Math.round(maxMs)))}` : level.search
    const line = await waitFor('bestmove', () => send(`go ${go}${only}`))
    const uci = line.split(' ')[1]
    return uci && uci !== '(none)' ? parseUci(uci) : null
  }
  const result = queue.then(search, search)
  queue = result.catch(() => {})
  return result
}
