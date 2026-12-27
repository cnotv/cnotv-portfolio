import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import type { App } from 'vue'
import { CI_CHECKS, CI_REQUEST, CI_STAGES, STEP_SCROLL_PIXELS } from './config'
import CiFlow from './CiFlow.vue'
import StepPlayer from './StepPlayer.vue'
import { readingSeconds, stepState } from './stepPlayback'
import type { StepPlayback } from './types'

const { bendStage, createBendStage } = vi.hoisted(() => {
  const bendStage = { setImages: vi.fn(), draw: vi.fn(), dispose: vi.fn() }
  return { bendStage, createBendStage: vi.fn(() => bendStage) }
})
vi.mock('./bendStage', () => ({ createBendStage }))
// The mock has to be resolved before two players ask for it at once, or one gets the real stage.
await import('./bendStage')

const STEPS = [CI_REQUEST, ...CI_CHECKS, ...CI_STAGES]
const LAST = STEPS.length - 1

// jsdom has no animations.
Object.assign(Element.prototype, { getAnimations: () => [] })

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
/** The state of the line into each step after the first. */
const lineStates = (): (string | null)[] =>
  [...host.querySelectorAll('svg .flow-trail')]
    .map((stretch) => stretch.getAttribute('data-state'))
    .reverse()
const stopStates = (): (string | null)[] =>
  [...host.querySelectorAll('svg .flow-node')].map((stop) => stop.getAttribute('data-state'))
/** The states once this many steps are explained. */
const statesAfter = (explainedCount: number): string[] =>
  STEPS.map((_, index) => stepState(index, explainedCount))
const pickStop = (label: string, event: Event = new Event('click')): Promise<void> => {
  host.querySelector(`svg [aria-label="${label}"]`)?.dispatchEvent(event)
  return nextTick()
}
const isLoading = (): boolean =>
  host.querySelector<HTMLElement>('li[data-state="current"]')?.style.animationPlayState ===
  'running'

describe('StepPlayer', () => {
  beforeEach(() => mountPlayer(false))
  afterEach(() => {
    app.unmount()
    vi.restoreAllMocks()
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

  it('keeps the part of the diagram that a phone shows at the current step', async () => {
    // Arrange
    const shownX = (): string | undefined =>
      host.querySelector<HTMLElement>('.flow-window')?.style.getPropertyValue('--flow-x')
    const stopX = (label: string): string | undefined =>
      host
        .querySelector(`svg [aria-label="${label}"]`)
        ?.getAttribute('transform')
        ?.match(/[\d.]+/)?.[0]
    const stopsX = ['Pull request', 'Merge', 'Monitoring'].map((label) => Number(stopX(label)) + 1)

    // Act
    const atStart = shownX()
    await pickStop('Merge')
    const atMerge = shownX()
    await finishAll()

    // Assert
    expect([atStart, atMerge, shownX()].map(Number)).toEqual(stopsX)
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
    expect(stepStates()).toEqual(statesAfter(1 + CI_CHECKS.length))
  })

  it('plays again from a stop picked after the end', async () => {
    // Arrange
    await finishAll()

    // Act
    await pickStop(STEPS[0].name)

    // Assert
    expect(stepStates()).toEqual(statesAfter(0))
  })

  it.each([
    { explained: 0, moment: 'at the start' },
    { explained: 1, moment: 'on the way to the first check' },
    { explained: 1 + CI_CHECKS.length, moment: 'on the way to the merge' },
    { explained: STEPS.length, moment: 'at the end' }
  ])('checks each stop off together with the line into it $moment', async ({ explained }) => {
    // Act
    await STEPS.slice(0, explained).reduce(
      (finished) => finished.then(finishReading),
      Promise.resolve()
    )

    // Assert
    const [, ...lines] = statesAfter(explained)
    expect(stopStates()).toEqual(statesAfter(explained))
    expect(lineStates()).toEqual(lines)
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

  it('lays out all of its images once the page has loaded', async () => {
    // Arrange
    const isWaiting = (): boolean => host.querySelector('.step-player--first-image') !== null
    app.unmount()
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')
    mountPlayer(false)
    const beforeLoad = isWaiting()

    // Act
    window.dispatchEvent(new Event('load'))

    // Assert
    expect(beforeLoad).toBe(true)
    await vi.waitFor(() => expect(isWaiting()).toBe(false))
  })

  it('lays out all of its images on screen, even while the page loads', async () => {
    // Arrange
    app.unmount()
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')
    mountPlayer(false)

    // Act
    await scrollIntoView(true)

    // Assert
    expect(host.querySelector('.step-player--first-image')).toBeNull()
  })

  it('loads only while it is on screen', async () => {
    // Act
    const beforeScroll = isLoading()
    await scrollIntoView(true)
    const onScreen = isLoading()
    await scrollIntoView(false)

    // Assert
    expect([beforeScroll, onScreen, isLoading()]).toEqual([false, true, false])
  })
})

describe('StepPlayer while scrolling', () => {
  interface FakeAnimation {
    animationName: string
    currentTime: number
    effect: { getTiming: () => { iterations: number } }
  }
  const DURATIONS = STEPS.map(({ text }) => readingSeconds(text))
  const createAnimation = (iterations: number): FakeAnimation => ({
    animationName: 'animation',
    currentTime: 0,
    effect: { getTiming: () => ({ iterations }) }
  })
  let clock: FakeAnimation
  let loader: FakeAnimation

  const scrollAlongTrack = async (pixels: number): Promise<void> => {
    const player = host.querySelector('.step-player__stage')
    if (player) Object.assign(player, { getBoundingClientRect: () => ({ top: pixels }) })
    window.dispatchEvent(new Event('scroll'))
    await nextTick()
    await nextTick()
  }
  const trackRoom = (): number =>
    parseFloat(
      host
        .querySelector<HTMLElement>('.step-player')
        ?.style.getPropertyValue('--step-player-room') ?? ''
    )
  const pixelsFor = (seconds: number): number => seconds * STEP_SCROLL_PIXELS

  beforeEach(async () => {
    clock = createAnimation(1)
    loader = createAnimation(Infinity)
    vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void) => {
      callback(0)
      return 0
    })
    mountPlayer(false)
    host.querySelectorAll('li').forEach((step) => {
      Object.assign(step, { getAnimations: () => [clock, loader] })
    })
    await scrollIntoView(true)
  })
  afterEach(() => {
    app.unmount()
    vi.unstubAllGlobals()
  })

  it('moves the step by exactly what was scrolled, on and back', async () => {
    // Act
    await scrollAlongTrack(pixelsFor(3))
    const afterDown = clock.currentTime
    await scrollAlongTrack(pixelsFor(1))

    // Assert
    expect(afterDown).toBeCloseTo(3000)
    expect(clock.currentTime).toBeCloseTo(1000)
    expect(stepStates()).toEqual(statesAfter(0))
  })

  it('goes on to a later step and back to an earlier one', async () => {
    // Act
    await scrollAlongTrack(pixelsFor(DURATIONS[0] + DURATIONS[1] + 1))
    const afterDown = stepStates()
    await scrollAlongTrack(pixelsFor(DURATIONS[0] + 1))

    // Assert
    expect(afterDown).toEqual(statesAfter(2))
    expect(stepStates()).toEqual(statesAfter(1))
    expect(clock.currentTime).toBeCloseTo(1000)
  })

  it('carries on from where the steps have played to by themselves', async () => {
    // Arrange
    clock.currentTime = 2000

    // Act
    await scrollAlongTrack(pixelsFor(1))

    // Assert
    expect(clock.currentTime).toBeCloseTo(3000)
  })

  it('waits while the page scrolls and carries on once it stops', async () => {
    // Act
    await scrollAlongTrack(pixelsFor(1))
    const whileScrolling = isLoading()

    // Assert
    expect(whileScrolling).toBe(false)
    await vi.waitFor(() => expect(isLoading()).toBe(true))
  })

  it('leaves the loader turning', async () => {
    // Act
    await scrollAlongTrack(pixelsFor(3))

    // Assert
    const spinner = host.querySelector<SVGElement>('.flow-node__loader')
    expect(spinner?.style.animationPlayState).toBe('running')
    expect(loader.currentTime).toBe(0)
  })

  it('has played every step when the workflow is let go', async () => {
    // Act
    await scrollAlongTrack(trackRoom())

    // Assert
    expect(stepStates()).toEqual(statesAfter(STEPS.length))
  })

  it('stays pinned only for as long as steps are left', async () => {
    // Arrange
    const roomToPlay = trackRoom()

    // Act
    await finishReading()
    const roomAfterOne = trackRoom()
    await finishAll()

    // Assert
    expect(roomToPlay - roomAfterOne).toBeCloseTo(pixelsFor(DURATIONS[0]))
    expect(trackRoom()).toBe(0)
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
    await nextTick()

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
