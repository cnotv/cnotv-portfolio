import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import type { App } from 'vue'
import StepPlayer from './StepPlayer.vue'

const STEPS = [
  { name: 'Checks', text: 'Every change is checked.' },
  { name: 'Merge', text: 'The change is merged.' },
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
  app = createApp(StepPlayer, { steps: STEPS, columns: 2 })
  app.mount(host)
}

const stepStates = (): (string | undefined)[] =>
  [...host.querySelectorAll('li')].map(({ dataset }) => dataset.state)
const finishReading = (): Promise<void> => {
  host
    .querySelector('[data-state="current"] .step-player__ring')
    ?.dispatchEvent(new Event('animationend'))
  return nextTick()
}
const press = (label: string): Promise<void> => {
  const button = [...host.querySelectorAll('button')].find(
    ({ textContent }) => textContent?.trim() === label
  )
  button?.click()
  return nextTick()
}
const isLoading = (): boolean => host.querySelector('.step-player--running') !== null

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
    expect(before).toEqual(['current', 'waiting', 'waiting'])
    expect(stepStates()).toEqual(['explained', 'current', 'waiting'])
  })

  it('ends with every step checked off and the last explanation showing', async () => {
    // Act
    await finishReading()
    await finishReading()
    await finishReading()

    // Assert
    expect(stepStates()).toEqual(['explained', 'explained', 'explained'])
    expect(host.querySelector('.step-player__text--shown')?.textContent).toBe(STEPS[2].text)
  })

  it('starts over on replay', async () => {
    // Arrange
    await finishReading()
    await finishReading()
    await finishReading()

    // Act
    await press('Replay')

    // Assert
    expect(stepStates()).toEqual(['current', 'waiting', 'waiting'])
  })

  it('goes to the step that is picked', async () => {
    // Act
    await press('Deploy')

    // Assert
    expect(stepStates()).toEqual(['explained', 'explained', 'current'])
    expect(host.querySelector('[aria-current="step"]')?.textContent?.trim()).toBe('Deploy')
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
  })
})
