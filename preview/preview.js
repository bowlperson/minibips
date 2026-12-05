import { WIDTH } from '../game/board.js'
import { makeSession } from '../game/session.js'
import { makeView } from '../game/view.js'

const screen = document.querySelector('.screen')
const surface = screen.querySelector('.surface')
const widget = { IMG: 'IMG', TEXT: 'TEXT' }
const prop = { VISIBLE: 'visible', TEXT: 'text', SRC: 'src', MORE: 'more', COLOR: 'color' }
const align = { CENTER_H: 'center', CENTER_V: 'center', LEFT: 'left' }

function createWidget(type, options) {
  const image = type === widget.IMG
  const element = document.createElement(image ? 'img' : 'div')
  if (image) {
    element.draggable = false
    element.alt = ''
  } else {
    element.style.fontSize = options.text_size + 'px'
    element.style.justifyContent = options.align_h === align.LEFT ? 'flex-start' : 'center'
  }

  function more({ x, y, w, h }) {
    if (x !== undefined) element.style.left = x + 'px'
    if (y !== undefined) element.style.top = y + 'px'
    if (w !== undefined) element.style.width = w + 'px'
    if (h !== undefined) element.style.height = h + 'px'
  }

  function setProperty(key, value) {
    if (key === prop.MORE) more(value)
    if (key === prop.VISIBLE) element.hidden = !value
    if (key === prop.TEXT) element.textContent = value
    if (key === prop.SRC) element.src = '../assets/bip6/' + value
    if (key === prop.COLOR) element.style.color = '#' + value.toString(16).padStart(6, '0')
  }

  more(options)
  if (image) setProperty(prop.SRC, options.src)
  else setProperty(prop.COLOR, options.color)
  surface.append(element)
  return { setEnable() {}, setProperty }
}

const view = makeView({ createWidget, widget, prop, align })
const storage = {
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
}
const session = makeSession(view, storage, () => {})

function scale() {
  surface.style.transform = 'scale(' + screen.clientWidth / WIDTH + ')'
}
new ResizeObserver(scale).observe(screen)
scale()

function point(event) {
  const bounds = screen.getBoundingClientRect()
  const factor = WIDTH / bounds.width
  return [(event.clientX - bounds.left) * factor, (event.clientY - bounds.top) * factor]
}

screen.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return
  screen.setPointerCapture(event.pointerId)
  session.down(...point(event))
})
screen.addEventListener('pointermove', event => {
  if (screen.hasPointerCapture(event.pointerId)) session.move(...point(event))
})
screen.addEventListener('pointerup', event => {
  if (screen.hasPointerCapture(event.pointerId)) session.up(...point(event))
})
screen.addEventListener('pointercancel', session.cancel)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) session.pause()
})
window.addEventListener('pagehide', session.dispose)

let keyboardX = WIDTH / 2
screen.addEventListener('keydown', event => {
  if (![' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'Escape'].includes(event.key)) return
  event.preventDefault()
  if (event.key === 'Escape' && !event.repeat) session.back()
  if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) session.primary()
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    keyboardX = Math.max(0, Math.min(WIDTH, keyboardX + (event.key === 'ArrowRight' ? 27 : -27)))
    session.aim(keyboardX)
  }
})
