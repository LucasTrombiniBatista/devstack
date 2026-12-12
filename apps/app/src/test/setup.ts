import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { resetDb } from './db'

// findBy/waitFor esperam até 3 s (padrão 1 s): as telas carregam sob demanda e leem o IndexedDB.
configure({ asyncUtilTimeout: 3000 })

// O jsdom não implementa estas APIs, que os componentes Radix e o dnd-kit usam.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver
Element.prototype.scrollIntoView ??= () => {}
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.setPointerCapture ??= () => {}
Element.prototype.releasePointerCapture ??= () => {}
window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  }) as MediaQueryList

beforeEach(async () => {
  await resetDb()
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  window.location.hash = ''
})
