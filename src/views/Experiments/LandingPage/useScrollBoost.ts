import { onMounted, onUnmounted, watch } from 'vue'
import type { Ref } from 'vue'
import { saveScroll, spendBoost } from './stepPlayback'

interface ScrollBoostTarget {
  /** The stretch of the page the workflow stays pinned along. */
  track: Ref<HTMLElement | null>
  /** The workflow. Its animations play faster together, the clock of the steps included. */
  player: Ref<HTMLElement | null>
  isRunning: Ref<boolean>
}

interface PinnedScroll {
  /** How many pixels the page has scrolled since the workflow was pinned. */
  pinnedPixels: () => number
}

/**
 * Tells the loader of the current step, which turns until the step ends and so has no progress to speed up.
 * @param animation An animation of the workflow.
 * @returns Whether it repeats without end.
 */
const isEndless = (animation: Animation): boolean =>
  animation.effect?.getTiming().iterations === Infinity

/**
 * Plays a pinned workflow faster while the page scrolls down along it, and leaves the scrolling itself alone.
 * @param target The workflow, the track it is pinned along and whether it plays.
 * @returns How far along the track it is.
 */
export const useScrollBoost = ({ track, player, isRunning }: ScrollBoostTarget): PinnedScroll => {
  let savedSeconds = 0
  let frame = 0
  let lastFrameAt = 0
  let lastPinnedPixels = 0

  const setSpeed = (speed: number): void =>
    player.value
      ?.getAnimations({ subtree: true })
      .filter((animation) => !isEndless(animation))
      .forEach((animation) => {
        animation.playbackRate = speed
      })

  const stop = (): void => {
    if (!frame) return
    cancelAnimationFrame(frame)
    frame = 0
    savedSeconds = 0
    setSpeed(1)
  }

  // On every frame, because each step starts animations of its own at the usual speed.
  const playFrame = (now: number): void => {
    const boost = spendBoost(savedSeconds, lastFrameAt ? (now - lastFrameAt) / 1000 : 0)
    if (!boost.savedSeconds) {
      stop()
      return
    }
    savedSeconds = boost.savedSeconds
    lastFrameAt = now
    setSpeed(boost.speed)
    frame = requestAnimationFrame(playFrame)
  }

  // A pinned workflow moves down along its track by exactly what the page scrolls.
  const pinnedPixels = (): number =>
    (player.value?.getBoundingClientRect().top ?? 0) -
    (track.value?.getBoundingClientRect().top ?? 0)

  const onScroll = (): void => {
    const pixels = pinnedPixels() - lastPinnedPixels
    lastPinnedPixels += pixels
    if (pixels <= 0 || !isRunning.value) return
    savedSeconds = saveScroll(savedSeconds, pixels)
    if (frame) return
    lastFrameAt = 0
    frame = requestAnimationFrame(playFrame)
  }

  watch(isRunning, (running) => {
    if (!running) stop()
  })

  onMounted(() => {
    lastPinnedPixels = pinnedPixels()
    window.addEventListener('scroll', onScroll, { passive: true })
  })

  onUnmounted(() => {
    window.removeEventListener('scroll', onScroll)
    cancelAnimationFrame(frame)
  })

  return { pinnedPixels }
}
