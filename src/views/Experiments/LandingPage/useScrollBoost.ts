import { onMounted, onUnmounted, watch } from 'vue'
import type { Ref } from 'vue'
import { STEP_SCROLL_ARRIVAL } from './config'
import { saveScroll, spendBoost } from './stepPlayback'

interface ScrollBoostTarget {
  /** Every animation inside it, the clock of the steps included, plays faster together. */
  player: Ref<HTMLElement | null>
  /** The explanation, all of which has to be on screen before scrolling counts. */
  panel: Ref<HTMLElement | null>
  isRunning: Ref<boolean>
}

/**
 * Plays a workflow faster while the page scrolls down through it, and leaves the scrolling itself alone.
 * @param target The workflow, its explanation and whether it plays.
 */
export const useScrollBoost = ({ player, panel, isRunning }: ScrollBoostTarget): void => {
  let savedSeconds = 0
  let frame = 0
  let lastFrameAt = 0
  let lastScrollY = 0

  const setSpeed = (speed: number): void =>
    player.value?.getAnimations({ subtree: true }).forEach((animation) => {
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

  // Scrolling a workflow into view must not play its first steps away.
  const hasArrived = (): boolean => {
    if (!player.value || !panel.value) return false
    const { top } = player.value.getBoundingClientRect()
    const { bottom } = panel.value.getBoundingClientRect()
    return top <= window.innerHeight * STEP_SCROLL_ARRIVAL && bottom <= window.innerHeight + 1
  }

  const onScroll = (): void => {
    const pixels = window.scrollY - lastScrollY
    lastScrollY = window.scrollY
    if (pixels <= 0 || !isRunning.value || !hasArrived()) return
    savedSeconds = saveScroll(savedSeconds, pixels)
    if (frame) return
    lastFrameAt = 0
    frame = requestAnimationFrame(playFrame)
  }

  watch(isRunning, (running) => {
    if (!running) stop()
  })

  onMounted(() => {
    lastScrollY = window.scrollY
    window.addEventListener('scroll', onScroll, { passive: true })
  })

  onUnmounted(() => {
    window.removeEventListener('scroll', onScroll)
    cancelAnimationFrame(frame)
  })
}
