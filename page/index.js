import { createWidget, widget, prop, align, event, setStatusBarVisible } from '@zos/ui'
import { setScrollLock } from '@zos/page'
import { onGesture, offGesture, onKey, offKey, GESTURE_RIGHT, KEY_BACK, KEY_EVENT_CLICK } from '@zos/interaction'
import { setPageBrightTime, resetPageBrightTime } from '@zos/display'
import { Screen } from '@zos/sensor'
import { LocalStorage } from '@zos/storage'
import { makeSession } from '../game/session.js'
import { makeView } from '../game/view.js'

Page({
  build() {
    setStatusBarVisible(false)
    setScrollLock({ lock: true })
    const view = makeView({ createWidget, widget, prop, align })
    const session = makeSession(view, new LocalStorage(), enabled => {
      if (enabled) setPageBrightTime({ brightTime: 30000 })
      else resetPageBrightTime()
    })
    this.session = session
    view.input.addEventListener(event.CLICK_DOWN, info => session.down(info.x, info.y))
    view.input.addEventListener(event.MOVE, info => session.move(info.x, info.y))
    view.input.addEventListener(event.CLICK_UP, info => session.up(info.x, info.y))
    onGesture({ callback: gesture => gesture === GESTURE_RIGHT && session.playing() })
    onKey({ callback: (key, action) => key === KEY_BACK && action === KEY_EVENT_CLICK && session.back() })

    this.screen = new Screen()
    this.screenChanged = status => {
      if (status === 2 || this.screen.getStatus() === 2) session.pause()
    }
    this.screen.onChange(this.screenChanged)
  },
  onDestroy() {
    if (this.screen) this.screen.offChange(this.screenChanged)
    if (this.session) this.session.dispose()
    offGesture()
    offKey()
  },
})
