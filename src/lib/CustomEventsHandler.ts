import Hammer from 'hammerjs'

type CustomEventsHandler = {
  haltEventListeners: string[]
  hammer?: HammerManager
  svgElement?: SVGElement
  previousTouchAction?: string
  init(options: SvgPanZoom.CustomEventOptions): void
  destroy(): void
}

// hammerjs registers touch listeners non-passive; native touch-action makes its preventDefault path unreachable
type HammerInputInternals = {
  evTarget?: string
  target: EventTarget
  domHandler: EventListener
}

const PassiveTouchInputBase = Hammer.TouchInput as unknown as typeof HammerInput

class PassiveTouchInput extends PassiveTouchInputBase {
  init() {
    const self = this as unknown as HammerInputInternals
    for (const type of (self.evTarget ?? '').split(' ')) {
      if (type) self.target.addEventListener(type, self.domHandler, { passive: true })
    }
  }

  destroy() {
    const self = this as unknown as HammerInputInternals
    for (const type of (self.evTarget ?? '').split(' ')) {
      if (type) self.target.removeEventListener(type, self.domHandler)
    }
  }
}

const handler = {
  haltEventListeners: ['touchstart', 'touchend', 'touchmove', 'touchleave', 'touchcancel'],
  init: function (this: CustomEventsHandler, options) {
    const instance = options.instance
    let initialScale = 1
    let pannedX = 0
    let pannedY = 0

    this.svgElement = options.svgElement
    this.hammer = new Hammer(options.svgElement, {
      inputClass: PassiveTouchInput as unknown as HammerInput
    })

    this.hammer.get('pinch').set({ enable: true })

    this.hammer.on('doubletap', function () {
      instance.zoomIn()
    })

    this.hammer.on('panstart panmove', function (ev) {
      if (ev.type === 'panstart') {
        pannedX = 0
        pannedY = 0
      }
      instance.panBy({ x: ev.deltaX - pannedX, y: ev.deltaY - pannedY })
      pannedX = ev.deltaX
      pannedY = ev.deltaY
    })

    this.hammer.on('pinchstart pinchmove', function (ev) {
      if (ev.type === 'pinchstart') {
        initialScale = instance.getZoom()
      }
      instance.zoomAtPoint(initialScale * ev.scale, { x: ev.center.x, y: ev.center.y })
    })

    // suppress touch scroll/zoom; set after Hammer init to override its value
    this.previousTouchAction = options.svgElement.style.touchAction
    options.svgElement.style.touchAction = 'none'
  },
  destroy: function (this: CustomEventsHandler) {
    this.hammer?.destroy()
    if (this.svgElement) {
      this.svgElement.style.touchAction = this.previousTouchAction ?? ''
    }
  }
} as CustomEventsHandler

export default handler
