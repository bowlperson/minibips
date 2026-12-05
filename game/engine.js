import {
  LEFT, RIGHT, CEILING, NET_Y, PADDLE_Y, PADDLE_NORMAL, PADDLE_WIDE, BALL_RADIUS,
  DROP_RADIUS, BRICK_X, BRICK_Y, BRICK_W, BRICK_H, COL_STEP, ROW_STEP, COLS, ROWS, STAGES,
} from './board.js'

export const STEP_MS = 1000 / 60
export const MAX_LIVES = 3
export const MAX_SCORE = 999999

const PADDLE_SPEED = 1650
const MAX_BALL_SPEED = 450
const CONTACT_GAP = 0.025
const SAME_TIME = 0.000001
const STREAK_SECONDS = 2.8
const WIDE_SECONDS = 10
const DROP_SPEED = 124
const WALL = -1
const PADDLE = -2
const NET = -3
const MISS = -4

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

export class Game {
  constructor() {
    this.bricks = new Uint8Array(COLS * ROWS)
    this.drops = new Uint8Array(COLS * ROWS)
    this.brickRevision = 0
    this.phase = 'title'
    this.stage = 0
    this.score = 0
    this.lives = MAX_LIVES
    this.drop = 0
    this.dropX = 0
    this.dropY = 0
    this.wide = 0
    this.shield = false
    this.chain = 0
    this.chainTime = 0
    this.speed = 0
    this.vx = 0
    this.vy = 0
    this.parkBall()
  }

  get paddleWidth() {
    return this.wide > 0 ? PADDLE_WIDE : PADDLE_NORMAL
  }

  start() {
    this.stage = 0
    this.score = 0
    this.lives = MAX_LIVES
    this.loadStage()
  }

  loadStage() {
    const { grid } = STAGES[this.stage]
    this.remaining = 0
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const index = row * COLS + col
        const cell = grid[row][col]
        this.bricks[index] = cell === '0' ? 0 : cell === '2' ? 2 : 1
        this.drops[index] = cell === 'W' ? 1 : cell === 'S' ? 2 : 0
        this.remaining += Number(this.bricks[index] > 0)
      }
    }
    this.brickRevision++
    this.prepareServe()
  }

  parkBall() {
    this.paddle = (LEFT + RIGHT) / 2
    this.target = this.paddle
    this.x = this.paddle
    this.y = PADDLE_Y - BALL_RADIUS - 3
  }

  prepareServe() {
    this.phase = 'ready'
    this.parkBall()
    this.drop = 0
    this.wide = 0
    this.shield = false
    this.chain = 0
    this.chainTime = 0
  }

  setTarget(x) {
    const half = this.paddleWidth / 2
    this.target = clamp(x, LEFT + half, RIGHT - half)
    if (this.phase === 'ready') {
      this.paddle = this.target
      this.x = this.paddle
    }
  }

  launch() {
    this.speed = 253 + this.stage * 17
    const horizontal = this.paddle < 195 ? 0.38 : -0.38
    this.vx = this.speed * horizontal
    this.vy = -this.speed * Math.sqrt(1 - horizontal * horizontal)
    this.phase = 'running'
  }

  advance() {
    if (this.phase !== 'clear') return
    this.stage++
    this.loadStage()
  }

  scorePoints(points) {
    this.score = Math.min(MAX_SCORE, this.score + points)
  }

  hitBrick(index, x, y) {
    this.bricks[index]--
    this.brickRevision++
    if (this.bricks[index] > 0) {
      this.scorePoints(8)
      return
    }
    this.chain = Math.min(5, this.chain + 1)
    this.chainTime = STREAK_SECONDS
    this.scorePoints(25 * this.chain)
    this.remaining--
    if (this.drop === 0 && this.drops[index] !== 0) {
      this.drop = this.drops[index]
      this.dropX = x + BRICK_W / 2
      this.dropY = y + BRICK_H
    }
    if (this.remaining === 0) {
      this.scorePoints(250 + 50 * this.lives)
      this.drop = 0
      this.phase = this.stage === STAGES.length - 1 ? 'won' : 'clear'
    }
  }

  bouncePaddle(center, half, paddleVelocity) {
    const offset = (this.x - center) / half
    let direction = clamp(offset * 0.81 + paddleVelocity * 0.000085, -0.86, 0.86)
    if (Math.abs(direction) < 0.13) {
      direction = (Math.sign(direction) || Math.sign(this.vx) || 1) * 0.13
    }
    this.speed = Math.min(MAX_BALL_SPEED, this.speed + 7)
    this.vx = this.speed * direction
    this.vy = -this.speed * Math.sqrt(1 - direction * direction)
  }

  step(seconds) {
    if (this.phase !== 'running') return

    this.chainTime = Math.max(0, this.chainTime - seconds)
    if (this.chainTime === 0) this.chain = 0
    this.wide = Math.max(0, this.wide - seconds)
    const half = this.paddleWidth / 2
    const start = this.paddle
    const target = clamp(this.target, LEFT + half, RIGHT - half)
    const maxMove = seconds * PADDLE_SPEED
    this.paddle += clamp(target - start, -maxMove, maxMove)
    const paddleVelocity = (this.paddle - start) / seconds

    this.moveBall(seconds, start, paddleVelocity, half)
    if (this.phase !== 'running' || this.drop === 0) return

    const nextY = this.dropY + DROP_SPEED * seconds
    const catchY = PADDLE_Y - DROP_RADIUS
    if (this.dropY <= catchY && nextY >= catchY) {
      const center = start + paddleVelocity * (catchY - this.dropY) / DROP_SPEED
      if (Math.abs(this.dropX - center) <= half + DROP_RADIUS) {
        if (this.drop === 1) {
          this.wide = WIDE_SECONDS
          this.paddle = clamp(this.paddle, LEFT + PADDLE_WIDE / 2, RIGHT - PADDLE_WIDE / 2)
        } else {
          this.shield = true
        }
        this.drop = 0
      }
    }
    this.dropY = nextY
    if (this.dropY > NET_Y + DROP_RADIUS) this.drop = 0
  }

  moveBall(seconds, paddleStart, paddleVelocity, half) {
    let remaining = seconds
    for (let contact = 0; contact < 5 && remaining > SAME_TIME; contact++) {
      const { x, y, vx, vy } = this
      let time = remaining + SAME_TIME
      let hit = WALL
      let normalX = 0
      let normalY = 0
      let paddleAtHit = 0
      let bx = 0
      let by = 0

      if (vx !== 0) {
        const wall = vx < 0 ? LEFT + BALL_RADIUS : RIGHT - BALL_RADIUS
        const t = (wall - x) / vx
        if (t <= remaining) {
          time = t
          normalX = vx < 0 ? 1 : -1
        }
      }
      if (vy < 0) {
        const t = (CEILING + BALL_RADIUS - y) / vy
        if (t <= remaining && t <= time + SAME_TIME) {
          if (t < time - SAME_TIME) normalX = 0
          time = t
          normalY = 1
        }
      }
      if (vy > 0) {
        const t = (PADDLE_Y - BALL_RADIUS - y) / vy
        if (t >= 0 && t < time) {
          paddleAtHit = paddleStart + paddleVelocity * (seconds - remaining + t)
          if (Math.abs(x + vx * t - paddleAtHit) <= half + BALL_RADIUS) {
            time = t
            hit = PADDLE
          }
        }
        const netCanCatch = this.shield && y <= NET_Y - BALL_RADIUS
        const floor = netCanCatch ? NET_Y - BALL_RADIUS : NET_Y + BALL_RADIUS
        const ground = (floor - y) / vy
        if (ground >= 0 && ground < time) {
          time = ground
          hit = netCanCatch ? NET : MISS
        }
      }

      // Only sweep the grid cells intersecting this step's bounding box.
      const endX = x + vx * remaining
      const endY = y + vy * remaining
      const firstRow = Math.max(0, Math.ceil((Math.min(y, endY) - BALL_RADIUS - BRICK_Y - BRICK_H) / ROW_STEP))
      const lastRow = Math.min(ROWS - 1, Math.floor((Math.max(y, endY) + BALL_RADIUS - BRICK_Y) / ROW_STEP))
      const firstCol = Math.max(0, Math.ceil((Math.min(x, endX) - BALL_RADIUS - BRICK_X - BRICK_W) / COL_STEP))
      const lastCol = Math.min(COLS - 1, Math.floor((Math.max(x, endX) + BALL_RADIUS - BRICK_X) / COL_STEP))
      for (let row = firstRow; row <= lastRow; row++) {
        const brickY = BRICK_Y + row * ROW_STEP
        for (let col = firstCol; col <= lastCol; col++) {
          const index = row * COLS + col
          if (this.bricks[index] === 0) continue
          const brickX = BRICK_X + col * COL_STEP
          const left = brickX - BALL_RADIUS
          const right = brickX + BRICK_W + BALL_RADIUS
          const top = brickY - BALL_RADIUS
          const bottom = brickY + BRICK_H + BALL_RADIUS
          if (vx === 0 && (x < left || x > right)) continue
          if (vy === 0 && (y < top || y > bottom)) continue

          const enterX = vx === 0 ? -Infinity : ((vx > 0 ? left : right) - x) / vx
          const exitX = vx === 0 ? Infinity : ((vx > 0 ? right : left) - x) / vx
          const enterY = vy === 0 ? -Infinity : ((vy > 0 ? top : bottom) - y) / vy
          const exitY = vy === 0 ? Infinity : ((vy > 0 ? bottom : top) - y) / vy
          const enter = Math.max(enterX, enterY)
          if (enter < 0 || enter >= time || enter > Math.min(exitX, exitY)) continue

          time = enter
          hit = index
          normalX = enterX >= enterY - SAME_TIME ? -Math.sign(vx) : 0
          normalY = enterY >= enterX - SAME_TIME ? -Math.sign(vy) : 0
          bx = brickX
          by = brickY
        }
      }

      if (time > remaining) {
        this.x = endX
        this.y = endY
        return
      }

      this.x = x + vx * time
      this.y = y + vy * time
      remaining -= time
      if (hit === MISS) {
        this.lives--
        if (this.lives > 0) this.prepareServe()
        else this.phase = 'over'
        return
      }
      if (hit === PADDLE) {
        this.bouncePaddle(paddleAtHit, half, paddleVelocity)
        this.y -= CONTACT_GAP
        continue
      }
      if (hit === NET) {
        this.shield = false
        normalX = 0
        normalY = -1
      }

      if (normalX) this.vx = -vx
      if (normalY) this.vy = -vy
      this.x += normalX * CONTACT_GAP
      this.y += normalY * CONTACT_GAP
      if (hit >= 0) {
        this.hitBrick(hit, bx, by)
        if (this.phase !== 'running') return
      }
    }
  }

  checkpoint() {
    if (!['ready', 'running', 'clear'].includes(this.phase)) return null
    // A run reopened after the app exits gets a fresh serve without losing a ball.
    return {
      stage: this.stage,
      score: this.score,
      lives: this.lives,
      cleared: this.phase === 'clear',
      bricks: Array.from(this.bricks),
    }
  }

  restore(saved) {
    if (!saved || !Number.isInteger(saved.stage) || !STAGES[saved.stage]) return false
    if (!Number.isInteger(saved.lives) || saved.lives < 1 || saved.lives > MAX_LIVES) return false
    if (!Number.isInteger(saved.score) || saved.score < 0 || saved.score > MAX_SCORE) return false
    if (!Array.isArray(saved.bricks) || saved.bricks.length !== this.bricks.length) return false
    const { grid } = STAGES[saved.stage]
    let remaining = 0
    for (let i = 0; i < saved.bricks.length; i++) {
      const hp = saved.bricks[i]
      const cell = grid[Math.floor(i / COLS)][i % COLS]
      const maximum = cell === '2' ? 2 : cell === '0' ? 0 : 1
      if (!Number.isInteger(hp) || hp < 0 || hp > maximum) return false
      remaining += Number(hp > 0)
    }
    if (Boolean(saved.cleared) !== (remaining === 0) || (saved.cleared && saved.stage >= STAGES.length - 1)) return false

    this.stage = saved.stage
    this.score = saved.score
    this.lives = saved.lives
    this.loadStage()
    this.bricks.set(saved.bricks)
    this.remaining = remaining
    if (this.remaining === 0) this.phase = 'clear'
    return true
  }
}
