import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import type { App } from 'vue'
import { CI_CHECKS, CI_STAGES } from './config'
import CiFlow from './CiFlow.vue'
import StepPlayer from './StepPlayer.vue'
import { stepState } from './stepPlayback'
import type { StepPlayback } from './types'

const { bendStage, createBendStage } = vi.hoisted(() => {
  const bendStage = { setImages: vi.fn(), draw: vi.fn(), dispose: vi.fn() }
  return { bendStage, createBendStage: vi.fn(() => bendStage) }
})
vi.mock('./bendStage', () => ({ createBendStage }))
// The mock has to be resolved before two players ask for it at once, or one gets the real stage.
await import('./bendStage')

const STEPS = [...CI_CHECKS, ...CI_STAGES]
const LAST = STEPS.length - 1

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
      { steps: STEPS },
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
/** The states once this many steps are explained. */
const statesAfter = (explainedCount: number): string[] =>
  STEPS.map((_, index) => stepState(index, explainedCount))
const pickStop = (label: string, event: Event = new Event('click')): Promise<void> => {
  host.querySelector(`svg.flow--wide [aria-label="${label}"]`)?.dispatchEvent(event)
  return nextTick()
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
    expect(before).toEqual(statesAfter(0))
    expect(stepStates()).toEqual(statesAfter(1))
  })

  it('ends with every step checked off and the last explanation showing', async () => {
    // Act
    await finishAll()

    // Assert
    expect(stepStates()).toEqual(statesAfter(STEPS.length))
    expect(host.querySelector('.step-player__step--shown p')?.textContent).toBe(STEPS[LAST].text)
  })

  it.each([
    { how: 'a click', event: () => new Event('click') },
    { how: 'the Enter key', event: () => new KeyboardEvent('keydown', { key: 'Enter' }) },
    { how: 'the space bar', event: () => new KeyboardEvent('keydown', { key: ' ' }) }
  ])('goes to the stop picked with $how', async ({ event }) => {
    // Act
    await pickStop('Merge', event())

    // Assert
    expect(stepStates()).toEqual(statesAfter(CI_CHECKS.length))
  })

  it('plays again from a stop picked after the end', async () => {
    // Arrange
    await finishAll()

    // Act
    await pickStop(STEPS[0].name)

    // Assert
    expect(stepStates()).toEqual(statesAfter(0))
  })

  it('runs the green line through the checks one by one, then on to the last stop', async () => {
    // Act
    const before = diagramStates()
    await finishReading()
    const afterFirstCheck = diagramStates()
    await finishAll()

    // Assert
    expect(before).toEqual(statesAfter(0))
    expect(afterFirstCheck).toEqual(statesAfter(1))
    expect(diagramStates()).toEqual(statesAfter(STEPS.length))
  })

  it('shows a described image for every step', () => {
    // Act
    const images = [...host.querySelectorAll('li img')].map((image) => ({
      src: image.getAttribute('src'),
      alt: image.getAttribute('alt')
    }))

    // Assert
    expect(images).toEqual(STEPS.map(({ image }) => image))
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

describe('StepPlayer image bend', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    mountPlayer(false)
    host.querySelectorAll('img').forEach((image) => {
      Object.defineProperties(image, { complete: { value: true }, naturalWidth: { value: 1200 } })
    })
    await pickStop('Merge')
  })
  afterEach(() => {
    app.unmount()
    vi.unstubAllGlobals()
  })

  it('changes the image plainly until the graphics are there', () => {
    expect(bendStage.setImages).not.toHaveBeenCalled()
  })

  it.each([
    { way: 'from the right when going on', stop: 'Deploy', direction: 1 },
    { way: 'from the left when going back', stop: 'Lighthouse', direction: -1 }
  ])('pulls the next image in $way', async ({ stop, direction }) => {
    // Arrange
    await scrollIntoView(true)
    await vi.waitFor(() => expect(createBendStage).toHaveBeenCalled())
    const imageOf = (name: string): Element | null =>
      host.querySelector(`img[src="${STEPS.find((step) => step.name === name)?.image.src}"]`)

    // Act
    await pickStop(stop)

    // Assert
    expect(bendStage.setImages).toHaveBeenCalledWith(imageOf('Merge'), imageOf(stop), direction)
    expect(host.querySelector('.step-player__panel--bending')).not.toBeNull()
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
    expect(host.querySelector('button, [role="button"]')).toBeNull()
    expect(host.querySelector('svg [data-state]:not([data-state="explained"])')).toBeNull()
  })
})
