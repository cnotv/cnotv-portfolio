import { onUnmounted, ref } from 'vue'
import type { Ref } from 'vue'
import { BEND_MARGIN, BEND_SECONDS, OBJECT_MAX_PIXEL_RATIO } from './config'
import { pageLoaded } from '@/utils/pageLoaded'
import type { BendDirection, BendStage } from './types'

interface ImageBend {
  /** Whether the canvas stands in for the images. */
  isBending: Ref<boolean>
  /** Loads Three.js, once, when the images are about to be needed. */
  prepare: () => Promise<void>
  /** Bends one image into the next. Does nothing until everything it needs is there. */
  bend: (before: HTMLImageElement, after: HTMLImageElement, direction: BendDirection) => void
}

const isLoaded = ({ complete, naturalWidth }: HTMLImageElement): boolean =>
  complete && naturalWidth > 0

// Laid out from the image, so it fits wherever the page puts it.
const placeOver = (canvas: HTMLCanvasElement, image: HTMLImageElement): void => {
  const parent = canvas.offsetParent?.getBoundingClientRect()
  const { left, top, width, height } = image.getBoundingClientRect()
  const pixelRatio = Math.min(window.devicePixelRatio, OBJECT_MAX_PIXEL_RATIO)
  const [fullWidth, fullHeight] = [width, height].map((size) => size * (1 + BEND_MARGIN * 2))
  canvas.width = Math.round(fullWidth * pixelRatio)
  canvas.height = Math.round(fullHeight * pixelRatio)
  Object.assign(canvas.style, {
    left: `${left - (parent?.left ?? 0) - width * BEND_MARGIN}px`,
    top: `${top - (parent?.top ?? 0) - height * BEND_MARGIN}px`,
    width: `${fullWidth}px`,
    height: `${fullHeight}px`
  })
}

/**
 * Bends the images of a workflow into each other on a canvas over them.
 * @param canvas The canvas, placed by its nearest positioned parent.
 * @returns Whether it is bending, and the functions that prepare and play it.
 */
export const useImageBend = (canvas: Ref<HTMLCanvasElement | null>): ImageBend => {
  const isBending = ref(false)
  let stage: BendStage | null = null
  let preparing: Promise<void> | null = null
  let frame = 0
  let isGone = false

  const load = async (): Promise<void> => {
    try {
      await pageLoaded()
      const { createBendStage } = await import('./bendStage')
      if (canvas.value && !isGone) stage = createBendStage(canvas.value)
    } catch {
      // Decoration only: without WebGL the images fade into each other.
      stage = null
    }
  }

  const bend: ImageBend['bend'] = (before, after, direction) => {
    cancelAnimationFrame(frame)
    isBending.value = false
    const bendStage = stage
    if (!bendStage || !canvas.value || !isLoaded(before) || !isLoaded(after)) return

    placeOver(canvas.value, after)
    bendStage.setImages(before, after, direction)
    bendStage.draw(0)
    isBending.value = true
    const startedAt = performance.now()
    const drawFrame = (now: number): void => {
      const share = Math.min(Math.max(now - startedAt, 0) / 1000 / BEND_SECONDS, 1)
      bendStage.draw(share)
      if (share < 1) frame = requestAnimationFrame(drawFrame)
      else isBending.value = false
    }
    frame = requestAnimationFrame(drawFrame)
  }

  onUnmounted(() => {
    isGone = true
    cancelAnimationFrame(frame)
    stage?.dispose()
  })

  return { isBending, prepare: () => (preparing ??= load()), bend }
}
