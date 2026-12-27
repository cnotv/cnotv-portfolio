import { onMounted, onUnmounted, ref } from 'vue'
import type { Ref } from 'vue'
import { STEP_SCROLL_REST } from './config'

interface PinnedScrollTarget {
  /** The stretch of the page the workflow stays pinned along. */
  track: Ref<HTMLElement | null>
  /** The workflow. */
  player: Ref<HTMLElement | null>
  /** Called once a frame with the pixels scrolled since the last call, up being negative. */
  onMove: (pixels: number) => void
}

interface PinnedScroll {
  /** Whether the page is being scrolled along the workflow. */
  isScrolling: Ref<boolean>
  /** How many pixels the page has scrolled since the workflow was pinned. */
  pinnedPixels: () => number
  /** Counts from here, after the track changed length and moved the workflow without scrolling. */
  restart: () => void
}

/**
 * Follows the scrolling of the page along a pinned workflow, and leaves the scrolling itself alone.
 * @param target The workflow, the track it is pinned along and what to do when it moves.
 * @returns Whether it scrolls, how far along the track it is, and a way to count from there.
 */
export const usePinnedScroll = ({ track, player, onMove }: PinnedScrollTarget): PinnedScroll => {
  const isScrolling = ref(false)
  let rest: ReturnType<typeof setTimeout> | undefined
  let frame = 0
  let lastPinnedPixels = 0

  // A pinned workflow moves down along its track by exactly what the page scrolls.
  const pinnedPixels = (): number =>
    (player.value?.getBoundingClientRect().top ?? 0) -
    (track.value?.getBoundingClientRect().top ?? 0)

  const follow = (): void => {
    frame = 0
    const pixels = pinnedPixels() - lastPinnedPixels
    // Less than a pixel is only the browser rounding the position; it adds up until it counts.
    if (Math.abs(pixels) < 1) return
    lastPinnedPixels += pixels
    onMove(pixels)
    isScrolling.value = true
    clearTimeout(rest)
    rest = setTimeout(() => {
      isScrolling.value = false
    }, STEP_SCROLL_REST)
  }

  const onScroll = (): void => {
    if (!frame) frame = requestAnimationFrame(follow)
  }

  const restart = (): void => {
    lastPinnedPixels = pinnedPixels()
  }

  onMounted(() => {
    restart()
    window.addEventListener('scroll', onScroll, { passive: true })
  })

  onUnmounted(() => {
    window.removeEventListener('scroll', onScroll)
    cancelAnimationFrame(frame)
    clearTimeout(rest)
  })

  return { isScrolling, pinnedPixels, restart }
}
