import { vi } from 'vitest'

const observerMethods = {
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn()
}

function ObserverStub(this: Record<string, unknown>) {
  Object.assign(this, observerMethods)
}

vi.stubGlobal('ResizeObserver', ObserverStub)
vi.stubGlobal('IntersectionObserver', ObserverStub)
