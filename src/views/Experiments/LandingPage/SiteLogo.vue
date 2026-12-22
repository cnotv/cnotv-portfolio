<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { createLogoStage, drawLogo, resizeLogoStage, setLogoBrightness } from './logoStage'
import { getLogoTurn } from './logoTurn'
import { LOGO_DAMPING, LOGO_LONGEST_STEP, LOGO_REST } from './config'
import type { LogoStage, PointerPosition } from './types'

const canvas = ref<HTMLCanvasElement | null>(null)
const isReady = ref(false)

const listeners = new AbortController()
const pointer: PointerPosition = { x: 0, y: 0 }
let stage: LogoStage | null = null
let frame = 0
let startedAt = 0
let lastFrameAt = 0

const drawFrame = (now: number): void => {
  if (!stage) return
  const elapsed = Math.min((now - lastFrameAt) / 1000, LOGO_LONGEST_STEP)
  lastFrameAt = now
  drawLogo(
    stage,
    getLogoTurn(pointer, (now - startedAt) / 1000, window.scrollY / window.innerHeight),
    1 - Math.exp(-LOGO_DAMPING * elapsed)
  )
  frame = requestAnimationFrame(drawFrame)
}

const start = (): void => {
  cancelAnimationFrame(frame)
  lastFrameAt = performance.now()
  frame = requestAnimationFrame(drawFrame)
}

const stop = (): void => cancelAnimationFrame(frame)

const drawStill = (): void => {
  if (stage) drawLogo(stage, LOGO_REST, 1)
}

const followPointer = ({ clientX, clientY }: PointerEvent): void => {
  pointer.x = (clientX / window.innerWidth) * 2 - 1
  pointer.y = (clientY / window.innerHeight) * 2 - 1
}

const resizeObserver = new ResizeObserver(([entry]) => {
  if (!stage) return
  resizeLogoStage(stage, entry.contentRect.width, entry.contentRect.height)
  drawLogo(stage, LOGO_REST, 0)
})

// Moves only while it is on screen, and not at all when the visitor asked for less motion.
const animate = (element: HTMLCanvasElement): void => {
  startedAt = performance.now()
  window.addEventListener('pointermove', followPointer, {
    passive: true,
    signal: listeners.signal
  })
  const visibilityObserver = new IntersectionObserver(([entry]) =>
    entry.isIntersecting ? start() : stop()
  )
  visibilityObserver.observe(element)
  listeners.signal.addEventListener('abort', () => visibilityObserver.disconnect())
}

onMounted(async () => {
  const element = canvas.value
  if (!element) return
  try {
    const created = await createLogoStage(element)
    if (listeners.signal.aborted) return created.dispose()
    stage = created
  } catch {
    // Decoration only: without WebGL the hero is the photo and the name.
    return
  }

  const darkScheme = window.matchMedia('(prefers-color-scheme: dark)')
  const matchScheme = (): void => {
    if (!stage) return
    setLogoBrightness(stage, darkScheme.matches)
    drawLogo(stage, LOGO_REST, 0)
  }
  resizeLogoStage(stage, element.clientWidth, element.clientHeight)
  drawStill()
  matchScheme()
  darkScheme.addEventListener('change', matchScheme, { signal: listeners.signal })
  resizeObserver.observe(element)
  isReady.value = true
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) animate(element)
})

onUnmounted(() => {
  listeners.abort()
  resizeObserver.disconnect()
  stop()
  stage?.dispose()
  stage = null
})
</script>

<template>
  <canvas
    ref="canvas"
    class="site-logo"
    :class="{ 'site-logo--ready': isReady }"
    aria-hidden="true"
  />
</template>

<style scoped>
.site-logo {
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity var(--transition-logo);
}

.site-logo--ready {
  opacity: 1;
}
</style>
