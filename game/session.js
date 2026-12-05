import { CEILING } from './board.js'
import { Game, MAX_SCORE, STEP_MS } from './engine.js'

const FRAME_MS = 33
const WAKE_REFRESH_MS = 12000
const STORE_KEY = 'minibreaker-v1'

function contains(x, y, left, top, right, bottom) {
  return x >= left && x <= right && y >= top && y <= bottom
}

export function makeSession(view, storage, keepAwake) {
  const game = new Game()
  let best = 0
  let saved = null
  let lastWrite = null
  let suspended = false
  let timer = null
  let previous = 0
  let carry = 0
  let wakeAt = 0
  let press = null

  try {
    lastWrite = storage.getItem(STORE_KEY)
    const record = JSON.parse(lastWrite || '{}')
    if (Number.isInteger(record.best) && record.best >= 0 && record.best <= MAX_SCORE) best = record.best
    if (game.restore(record.run)) saved = game.checkpoint()
  } catch {
    // A missing or unreadable save can be replaced on the next checkpoint.
  }
  game.phase = 'title'

  function save() {
    best = Math.max(best, game.score)
    if (game.phase !== 'title') saved = game.checkpoint()
    const data = JSON.stringify({ best, run: saved })
    if (data === lastWrite) return
    try {
      storage.setItem(STORE_KEY, data)
      lastWrite = data
    } catch {
      // Keep the current session playable if storage runs out or is unavailable.
    }
  }

  function draw() {
    view.draw(game, suspended, Math.max(best, game.score), Boolean(saved))
  }

  function isRunning() {
    return game.phase === 'running' && !suspended
  }

  function refreshWake() {
    const time = Date.now()
    if (isRunning() && time >= wakeAt) {
      keepAwake(true)
      wakeAt = time + WAKE_REFRESH_MS
    }
  }

  function stopClock() {
    if (timer === null) return
    clearInterval(timer)
    timer = null
    keepAwake(false)
  }

  function frame() {
    const now = Date.now()
    const elapsed = now - previous
    previous = now
    // A frozen page should never fast-forward the ball through a life.
    if (elapsed > 400) {
      pause()
      return
    }
    carry += Math.min(67, Math.max(0, elapsed))
    while (carry >= STEP_MS && isRunning()) {
      game.step(STEP_MS / 1000)
      carry -= STEP_MS
    }
    if (!isRunning()) {
      stopClock()
      save()
    }
    draw()
  }

  function startClock() {
    previous = Date.now()
    carry = 0
    wakeAt = 0
    refreshWake()
    timer = setInterval(frame, FRAME_MS)
  }

  function pause() {
    press = null
    if (!isRunning()) return
    suspended = true
    stopClock()
    save()
    draw()
  }

  function toTitle() {
    stopClock()
    save()
    suspended = false
    game.phase = 'title'
    draw()
  }

  function primary(startNew = false) {
    if (suspended) {
      suspended = false
      startClock()
    } else if (game.phase === 'title') {
      if (startNew || !game.restore(saved)) {
        game.start()
        save()
      }
    } else if (game.phase === 'over' || game.phase === 'won') {
      game.start()
      save()
    } else if (game.phase === 'ready') {
      game.launch()
      startClock()
    } else if (game.phase === 'clear') {
      game.advance()
      save()
    }
    draw()
  }

  function down(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return
    press = { x, y, moved: false, phase: game.phase, steer: false }
    if ((isRunning() && y >= CEILING) || (game.phase === 'ready' && y >= 369 && y <= 412)) {
      press.steer = true
      aim(x)
    }
    refreshWake()
  }

  function aim(x) {
    if (!Number.isFinite(x) || (!isRunning() && game.phase !== 'ready')) return
    game.setTarget(x)
    if (game.phase === 'ready') draw()
  }

  function move(x, y) {
    if (!press || !Number.isFinite(x) || !Number.isFinite(y)) return
    if (Math.abs(x - press.x) + Math.abs(y - press.y) > 12) press.moved = true
    if (press.steer) aim(x)
  }

  function up(x, y) {
    if (!press || !Number.isFinite(x) || !Number.isFinite(y)) {
      press = null
      return
    }
    move(x, y)
    const tap = press
    press = null
    if (tap.moved || tap.phase !== game.phase) return
    if (game.phase === 'title') {
      if (contains(x, y, 64, 340, 326, 402)) primary()
      else if (saved && contains(x, y, 75, 403, 315, 449)) primary(true)
      return
    }
    if (isRunning()) {
      if (contains(x, y, 305, 53, 373, 110)) pause()
      return
    }
    if (suspended || game.phase === 'over' || game.phase === 'won') {
      if (contains(x, y, 46, 408, 344, 449)) {
        toTitle()
        return
      }
    }
    if (game.phase === 'ready' && contains(x, y, 305, 53, 373, 110)) {
      toTitle()
      return
    }
    if (contains(x, y, 101, 318, 289, 369) || (game.phase === 'ready' && tap.steer)) primary()
  }

  function back() {
    if (isRunning()) {
      pause()
      return true
    }
    if (game.phase === 'title') return false
    toTitle()
    return true
  }

  draw()
  return {
    down, move, up, aim, pause, back, primary,
    cancel() { press = null },
    playing() { return isRunning() || game.phase === 'ready' },
    dispose() { stopClock(); save() },
  }
}
