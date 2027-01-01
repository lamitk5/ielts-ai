import { expect, vi } from 'vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import * as matchers from '@testing-library/jest-dom/matchers'

const { lottieMock } = vi.hoisted(() => {
  function createLottieAnimation() {
    const listeners = new Map()
    return {
      totalFrames: 30,
      play() {},
      pause() {},
      stop() {},
      destroy() {},
      goToAndStop() {},
      goToAndPlay() {},
      setSpeed() {},
      addEventListener(event, handler) {
        listeners.set(event, handler)
        if (event === 'DOMLoaded') queueMicrotask(() => handler?.())
      },
      removeEventListener(event) {
        listeners.delete(event)
      },
    }
  }

  return {
    lottieMock: {
      loadAnimation: () => createLottieAnimation(),
      destroy() {},
      setQuality() {},
    },
  }
})

vi.mock('lottie-web', () => ({ default: lottieMock }))
vi.mock('lottie-web/build/player/lottie_light', () => ({ default: lottieMock }))
vi.mock('lottie-web/build/player/lottie_light.min.js', () => ({ default: lottieMock }))
vi.mock('lottie-web/build/player/esm/lottie_light.min.js', () => ({ default: lottieMock }))

expect.extend(matchers)

afterEach(() => cleanup())

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
})

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

window.ResizeObserver = ResizeObserverMock

class IntersectionObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

window.IntersectionObserver = IntersectionObserverMock

if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => ({
    fillRect() {},
    clearRect() {},
    getImageData: () => ({ data: [] }),
    putImageData() {},
    createImageData: () => [],
    setTransform() {},
    drawImage() {},
    save() {},
    restore() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    stroke() {},
    fill() {},
    translate() {},
    scale() {},
    rotate() {},
    arc() {},
    fillText() {},
    measureText: () => ({ width: 0 }),
    transform() {},
    rect() {},
    clip() {},
    canvas: {},
  })
}
