import {
  WIDTH, HEIGHT, LEFT, RIGHT, NET_Y, PADDLE_Y, PADDLE_H, PADDLE_NORMAL, PADDLE_WIDE,
  BALL_RADIUS, DROP_RADIUS, BRICK_X, BRICK_Y, BRICK_W, BRICK_H, COL_STEP, ROW_STEP, COLS,
  ROWS, STAGES,
} from './board.js'

const WHITE = 0xedf3ed
const INK = 0x091e22
const MUTED = 0xa1bad0
const MINT = 0x8ef0cc
const GOLD = 0xf8d679

export function makeView({ createWidget, widget, prop, align }) {
  const input = createWidget(widget.IMG, { x: 0, y: 0, w: WIDTH, h: HEIGHT, src: 'arena.png' })

  function image(src, x, y, w, h) {
    const node = createWidget(widget.IMG, { src, x, y, w, h })
    node.setEnable(false)
    return { node, x, y, w, src, visible: true, move: { x, y, w } }
  }

  function label(x, y, w, h, textSize, color, alignH = align.CENTER_H) {
    const node = createWidget(widget.TEXT, {
      x, y, w, h,
      text: '',
      text_size: textSize,
      color,
      align_h: alignH,
      align_v: align.CENTER_V,
    })
    node.setEnable(false)
    return { node, text: '', color, visible: true }
  }

  function show(item, visible) {
    if (item.visible === visible) return
    item.visible = visible
    item.node.setProperty(prop.VISIBLE, visible)
  }

  function text(item, value, color = item.color) {
    if (item.text !== value) {
      item.text = value
      item.node.setProperty(prop.TEXT, value)
    }
    if (item.color !== color) {
      item.color = color
      item.node.setProperty(prop.COLOR, color)
    }
  }

  function source(item, src) {
    if (item.src === src) return
    item.src = src
    item.node.setProperty(prop.SRC, src)
  }

  function position(item, x, y, w = item.w) {
    const nextX = Math.round(x)
    const nextY = Math.round(y)
    if (item.x === nextX && item.y === nextY && item.w === w) return
    item.x = item.move.x = nextX
    item.y = item.move.y = nextY
    item.w = item.move.w = w
    item.node.setProperty(prop.MORE, item.move)
  }

  const score = label(34, 76, 128, 29, 26, WHITE, align.LEFT)
  const stage = label(151, 76, 98, 29, 23, WHITE)
  const lives = Array.from({ length: 3 }, (_, i) => image('life-on.png', 248 + i * 17, 84, 12, 12))
  const bricks = []
  const brickSources = []
  for (let row = 0; row < ROWS; row++) {
    brickSources.push(['', 'brick-' + row + '-1.png', 'brick-' + row + '-2.png'])
    for (let col = 0; col < COLS; col++) {
      const brick = image(brickSources[row][1], BRICK_X + col * COL_STEP, BRICK_Y + row * ROW_STEP, BRICK_W, BRICK_H)
      show(brick, false)
      bricks.push(brick)
    }
  }

  const net = image('net.png', LEFT, NET_Y - 1, RIGHT - LEFT, 4)
  const paddle = image('paddle.png', 157, PADDLE_Y, PADDLE_NORMAL, PADDLE_H)
  const drop = image('drop-1.png', 0, 0, DROP_RADIUS * 2, DROP_RADIUS * 2)
  const ball = image('ball.png', 190, 365, BALL_RADIUS * 2, BALL_RADIUS * 2)
  const footer = label(46, 412, 298, 28, 17, MUTED)
  const card = image('card.png', 50, 259, 290, 112)
  const cardTitle = label(58, 265, 274, 35, 25, WHITE)
  const cardDetail = label(58, 298, 274, 23, 17, MUTED)
  const cardAction = label(111, 325, 168, 37, 21, INK)
  const cardItems = [card, cardTitle, cardDetail, cardAction]
  const titleBackground = image('title.png', 0, 0, WIDTH, HEIGHT)
  const bestScore = label(80, 309, 230, 29, 25, WHITE)
  const titleAction = label(65, 342, 260, 55, 26, INK)
  const titleFooter = label(62, 409, 266, 28, 17, MUTED)
  const titleItems = [titleBackground, bestScore, titleAction, titleFooter]
  const dropSources = ['', 'drop-1.png', 'drop-2.png']
  let brickRevision = -1
  let previousMode = ''

  function draw(game, paused, best, hasSave) {
    const mode = paused ? 'paused' : game.phase
    if (mode === 'title' || previousMode === 'title') {
      for (const item of titleItems) show(item, mode === 'title')
    }
    if (mode === 'title') {
      text(bestScore, String(best).padStart(6, '0'))
      text(titleAction, hasSave ? 'CONTINUE  ›' : 'PLAY  ›')
      text(titleFooter, hasSave ? 'NEW RUN' : 'DRAG TO AIM  /  TAP TO SERVE', hasSave ? MINT : MUTED)
      previousMode = mode
      return
    }
    // During play, only the moving sprites and changed values cross into native UI.
    if (brickRevision !== game.brickRevision) {
      brickRevision = game.brickRevision
      for (let i = 0; i < bricks.length; i++) {
        const hp = game.bricks[i]
        if (hp) source(bricks[i], brickSources[Math.floor(i / COLS)][hp])
        show(bricks[i], hp > 0)
      }
    }
    if (score.value !== game.score) {
      score.value = game.score
      text(score, String(game.score).padStart(6, '0'))
    }
    if (stage.value !== game.stage) {
      stage.value = game.stage
      text(stage, '0' + (game.stage + 1) + ' / 0' + STAGES.length)
    }
    if (lives.value !== game.lives) {
      lives.value = game.lives
      for (let i = 0; i < lives.length; i++) source(lives[i], i < game.lives ? 'life-on.png' : 'life-off.png')
    }

    const paddleWidth = game.paddleWidth
    source(paddle, paddleWidth === PADDLE_WIDE ? 'paddle-wide.png' : 'paddle.png')
    position(paddle, game.paddle - paddleWidth / 2, PADDLE_Y, paddleWidth)
    position(ball, game.x - BALL_RADIUS, game.y - BALL_RADIUS)
    show(ball, mode !== 'over' && mode !== 'won' && mode !== 'clear')
    show(net, game.shield && (mode === 'running' || mode === 'paused'))
    if (game.drop) {
      source(drop, dropSources[game.drop])
      position(drop, game.dropX - DROP_RADIUS, game.dropY - DROP_RADIUS)
    }
    show(drop, game.drop > 0 && (mode === 'running' || mode === 'paused'))

    for (const item of cardItems) show(item, mode !== 'running')
    if (mode !== previousMode) {
      if (mode === 'ready') {
        text(cardTitle, STAGES[game.stage].name)
        text(cardDetail, 'Slide below to aim')
        text(cardAction, 'SERVE  ›')
      } else if (mode === 'paused') {
        text(cardTitle, 'PAUSED')
        text(cardDetail, 'Your run is saved')
        text(cardAction, 'RESUME  ›')
      } else if (mode === 'clear') {
        text(cardTitle, 'STAGE CLEAR')
        text(cardDetail, '+' + (250 + 50 * game.lives) + ' stage bonus')
        text(cardAction, 'NEXT STAGE  ›')
      } else if (mode === 'over' || mode === 'won') {
        text(cardTitle, mode === 'won' ? 'ALL CLEAR' : 'GAME OVER')
        text(cardDetail, 'BEST  ' + String(best).padStart(6, '0'))
        text(cardAction, 'PLAY AGAIN  ›')
      }
    }

    if (mode === 'paused' || mode === 'over' || mode === 'won') {
      text(footer, 'TITLE SCREEN', MINT)
    } else if (mode === 'running') {
      const chain = game.chain > 1 ? game.chain : 0
      const powerCode = Number(game.wide > 0) + 2 * Number(game.shield)
      if (mode !== previousMode || chain !== footer.chain || powerCode !== footer.powerCode) {
        footer.chain = chain
        footer.powerCode = powerCode
        const combo = chain ? '×' + chain + ' STREAK' : ''
        const power = ['', 'WIDE PADDLE', 'SHIELD READY', 'WIDE + SHIELD'][powerCode]
        text(footer, combo && power ? combo + '  /  ' + power : combo || power || 'DRAG TO MOVE', combo ? GOLD : power ? MINT : MUTED)
      }
    } else {
      text(footer, mode === 'ready' ? game.lives + ' BALLS LEFT' : '', MUTED)
    }
    previousMode = mode
  }

  return { input, draw }
}
