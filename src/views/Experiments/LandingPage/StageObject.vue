<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { getObjectTurn, getScrolledScreens } from './objectTurn'
import { OBJECT_DAMPING, OBJECT_LONGEST_STEP, OBJECT_LOOKS } from './config'
import { pageLoaded } from '@/utils/pageLoaded'
import type { ObjectShape, ObjectStage, PointerPosition } from './types'

const props = defineProps<{ shape: ObjectShape }>()

const { rest } = OBJECT_LOOKS[props.shape]
const canvas = ref<HTMLCanvasElement | null>(null)
const isReady = ref(false)

const listeners = new AbortController()
const { signal } = listeners
const pointer: PointerPosition = { x: 0, y: 0 }
let frame = 0

const watchVisibility = (
  element: HTMLElement,
  onChange: (isVisible: boolean) => void,
  rootMargin = '0px'
): (() => void) => {
  const observer = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), {
    rootMargin
  })
  observer.observe(element)
  signal.addEventListener('abort', () => observer.disconnect())
  return () => observer.disconnect()
}

const comesNear = (element: HTMLElement): Promise<void> =>
  new Promise((resolve) => {
    const stopWatching = watchVisibility(
      element,
      (isNear) => {
        if (!isNear) return
        stopWatching()
        resolve()
      },
      '50%'
    )
  })

const followPointer = ({ clientX, clientY }: PointerEvent): void => {
  pointer.x = (clientX / window.innerWidth) * 2 - 1
  pointer.y = (clientY / window.innerHeight) * 2 - 1
}

// Moves only while it is on screen, and not at all when the visitor asked for less motion.
const animate = (element: HTMLElement, stage: ObjectStage): void => {
  const startedAt = performance.now()
  let lastFrameAt = startedAt
  const drawFrame = (now: number): void => {
    const elapsed = Math.min((now - lastFrameAt) / 1000, OBJECT_LONGEST_STEP)
    lastFrameAt = now
    const { scrollY, innerHeight } = window
    const { top, height } = element.getBoundingClientRect()
    const scrolledScreens = getScrolledScreens(top + height / 2 + scrollY, scrollY, innerHeight)
    stage.draw(
      getObjectTurn(rest, pointer, (now - startedAt) / 1000, scrolledScreens),
      1 - Math.exp(-OBJECT_DAMPING * elapsed)
    )
    frame = requestAnimationFrame(drawFrame)
  }
  window.addEventListener('pointermove', followPointer, { passive: true, signal })
  watchVisibility(element, (isVisible) => {
    cancelAnimationFrame(frame)
    if (isVisible) frame = requestAnimationFrame(drawFrame)
  })
}

// Three.js is most of the page's weight, so it loads after the page, and each object is only
// built when it is about to be seen.
const createStage = async (element: HTMLCanvasElement): Promise<ObjectStage | null> => {
  try {
    await Promise.all([pageLoaded(), comesNear(element)])
    const { createObjectStage } = await import('./objectStage')
    return await createObjectStage(element, props.shape)
  } catch {
    // Decoration only: without WebGL the page is its photo, text and diagrams.
    return null
  }
}

onMounted(async () => {
  const element = canvas.value
  const stage = element && (await createStage(element))
  if (!stage) return
  if (signal.aborted) return stage.dispose()

  const darkScheme = window.matchMedia('(prefers-color-scheme: dark)')
  const redraw = (): void => {
    stage.setDark(darkScheme.matches)
    stage.resize(element.clientWidth, element.clientHeight)
    stage.draw(rest, 0)
  }
  redraw()
  darkScheme.addEventListener('change', redraw, { signal })
  const resizeObserver = new ResizeObserver(redraw)
  resizeObserver.observe(element)
  signal.addEventListener('abort', () => {
    resizeObserver.disconnect()
    cancelAnimationFrame(frame)
    stage.dispose()
  })
  isReady.value = true
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) animate(element, stage)
})

onUnmounted(() => listeners.abort())
</script>

<template>
  <canvas
    ref="canvas"
    class="stage-object"
    :class="{ 'stage-object--ready': isReady }"
    aria-hidden="true"
  />
</template>

<style scoped>
.stage-object {
  display: block;
  opacity: 0;
  transition: opacity var(--transition-object);
}

.stage-object--ready {
  opacity: 1;
}
</style>
