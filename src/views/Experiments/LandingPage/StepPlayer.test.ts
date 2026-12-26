import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import type { App } from 'vue'
import CiFlow from './CiFlow.vue'
import StepPlayer from './StepPlayer.vue'
import type { StepPlayback } from './types'

const STEPS = [
  { name: 'Checks', text: 'Every change is checked.' },
  { name: 'Merge', text: 'The change is merged.' },
  { name: 'Image', text: 'The image is built.' },
  { name: 'Deploy', text: 'The change goes live.' }
]

let host: HTMLElement
let app: App
let scrollIntoView: (isIntersecting: boolean) => Promise<void>

const mountPlayer = (isStill: boolean): void => {
  vi.stubGlobal('matchMedia', () => ({ matches: isStill }))
  vi.stubGlobal(
    'IntersectionObserver',
    vi.fn(function (
      this: Record<string, unknown>,
      notify: (entries: { isIntersecting: boolean }[]) => void
    ) {
      scrollIntoView = (isIntersecting) => {
        notify([{ isIntersecting }])
        return nextTick()
      }
      Object.assign(this, { observe: vi.fn(), disconnect: vi.fn() })
    })
  )
  host = document.createElement('div')
  app = createApp(() =>
    h(
      StepPlayer,
      { steps: STEPS, columns: 2 },
      { diagram: ({ playback }: { playback: StepPlayback }) => h(CiFlow, { playback }) }
    )
  )
  app.mount(host)
}

const stepStates = (): (string | undefined)[] =>
  [...host.querySelectorAll('li')].map(({ dataset }) => dataset.state)
const finishReading = (): Promise<void> => {
  host.querySelector('li[data-state="current"]')?.dispatchEvent(new Event('animationend'))
  return nextTick()
}
const finishAll = (): Promise<void> =>
  STEPS.reduce((finished) => finished.then(finishReading), Promise.resolve())
/** The state of each stretch of the green line, then of the last stop. */
const diagramStates = (): (string | null | undefined)[] => {
  const diagram = host.querySelector('svg.flow--wide')
  const stretches = [...(diagram?.querySelectorAll('clipPath rect') ?? [])]
  const lastStop = [...(diagram?.querySelectorAll(':scope > g[data-state]') ?? [])].slice(-1)
  return [...stretches, ...lastStop].map((part) => part.getAttribute('data-state'))
}
const press = (label: string): Promise<void> => {
  const button = [...host.querySelectorAll('button')].find(
    ({ textContent }) => textContent?.trim() === label
  )
  button?.click()
  return nextTick()
}
const isLoading = (): boolean =>
  host.querySelector<HTMLElement>('li[data-state="current"]')?.style.animationPlayState ===
  'running'

describe('StepPlayer', () => {
  beforeEach(() => mountPlayer(false))
  afterEach(() => {
    app.unmount()
    vi.unstubAllGlobals()
  })

  it('keeps every name and explanation in the page, in order', () => {
    // Act
    const texts = [...host.querySelectorAll('li')].map((step) => [
      step.querySelector('h3')?.textContent?.trim(),
      step.querySelector('p')?.textContent?.trim()
    ])

    // Assert
    expect(texts).toEqual(STEPS.map(({ name, text }) => [name, text]))
    expect(host.querySelector('li [hidden], li p[aria-hidden]')).toBeNull()
  })

  it('checks a step off once it was read and goes on to the next', async () => {
    // Arrange
    const before = stepStates()

    // Act
    await finishReading()

    // Assert
    expect(before).toEqual(['current', 'waiting', 'waiting', 'waiting'])
    expect(stepStates()).toEqual(['explained', 'current', 'waiting', 'waiting'])
  })

  it('ends with every step checked off and the last explanation showing', async () => {
    // Act
    await finishAll()

    // Assert
    expect(stepStates()).toEqual(['explained', 'explained', 'explained', 'explained'])
    expect(host.querySelector('.step-player__step--shown p')?.textContent).toBe(STEPS[3].text)
  })

  it('starts over on replay', async () => {
    // Arrange
    await finishAll()

    // Act
    await press('Replay')

    // Assert
    expect(stepStates()).toEqual(['current', 'waiting', 'waiting', 'waiting'])
  })

  it('goes a step on and a step back by hand', async () => {
    // Act
    await press('Next')
    await press('Next')
    const afterNext = stepStates()
    await press('Back')

    // Assert
    expect(afterNext).toEqual(['explained', 'explained', 'current', 'waiting'])
    expect(stepStates()).toEqual(['explained', 'current', 'waiting', 'waiting'])
  })

  it('runs the green line through the diagram along with the steps', async () => {
    // Act
    const before = diagramStates()
    await finishReading()
    const afterChecks = diagramStates()
    await finishAll()

    // Assert
    expect(before).toEqual(['current', 'waiting', 'waiting', 'waiting'])
    expect(afterChecks).toEqual(['explained', 'current', 'waiting', 'waiting'])
    expect(diagramStates()).toEqual(['explained', 'explained', 'explained', 'explained'])
  })

  it('loads only while it is on screen and not paused', async () => {
    // Act
    const beforeScroll = isLoading()
    await scrollIntoView(true)
    const onScreen = isLoading()
    await press('Pause')
    const paused = isLoading()
    await press('Play')
    const resumed = isLoading()
    await scrollIntoView(false)

    // Assert
    expect([beforeScroll, onScreen, paused, resumed, isLoading()]).toEqual([
      false,
      true,
      false,
      true,
      false
    ])
  })
})

describe('StepPlayer with reduced motion', () => {
  afterEach(() => {
    app.unmount()
    vi.unstubAllGlobals()
  })

  it('shows every explanation at once, without controls', () => {
    // Act
    mountPlayer(true)

    // Assert
    expect([...host.querySelectorAll('p')].map(({ textContent }) => textContent)).toEqual(
      STEPS.map(({ text }) => text)
    )
    expect(host.querySelector('button')).toBeNull()
    expect(host.querySelector('svg [data-state]:not([data-state="explained"])')).toBeNull()
  })
})
