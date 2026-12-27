<script setup lang="ts">
import * as THREE from 'three'
import { onMounted, onUnmounted, ref } from 'vue'
import { FLOW_FRAGMENT_SHADER, FLOW_VERTEX_SHADER } from './flowBackdropShader'
import {
  FLOW_COLORS,
  FLOW_FADE,
  FLOW_LINES,
  FLOW_MAX_PIXEL_RATIO,
  FLOW_SCALE,
  FLOW_SPEED
} from './config'
import { prefersReducedMotion } from '@/utils/prefersReducedMotion'

const canvas = ref<HTMLCanvasElement | null>(null)
const isStill = prefersReducedMotion()
const listeners = new AbortController()
let frame = 0
let dispose = (): void => {}

const createRenderer = (element: HTMLCanvasElement): THREE.WebGLRenderer | null => {
  try {
    return new THREE.WebGLRenderer({ canvas: element, alpha: true })
  } catch {
    // Decoration only: without WebGL the page keeps its plain background.
    return null
  }
}

onMounted(() => {
  const element = canvas.value
  const renderer = element && createRenderer(element)
  if (!element || !renderer) return
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, FLOW_MAX_PIXEL_RATIO))

  const uniforms = {
    seconds: { value: 0 },
    scroll: { value: 0 },
    startsAt: { value: 0 },
    fadeLength: { value: FLOW_FADE },
    pixelRatio: { value: renderer.getPixelRatio() },
    height: { value: 0 },
    scale: { value: FLOW_SCALE },
    lineCount: { value: FLOW_LINES },
    colors: { value: FLOW_COLORS.map(() => new THREE.Color()) }
  }
  const material = new THREE.ShaderMaterial({
    vertexShader: FLOW_VERTEX_SHADER,
    fragmentShader: FLOW_FRAGMENT_SHADER,
    uniforms,
    defines: { COLOR_COUNT: FLOW_COLORS.length },
    transparent: true,
    premultipliedAlpha: true
  })
  const geometry = new THREE.PlaneGeometry(2, 2)
  const scene = new THREE.Scene()
  scene.add(new THREE.Mesh(geometry, material))
  const camera = new THREE.Camera()
  const startedAt = performance.now()

  const draw = (): void => {
    uniforms.seconds.value = isStill ? 0 : ((performance.now() - startedAt) / 1000) * FLOW_SPEED
    uniforms.scroll.value = window.scrollY
    renderer.render(scene, camera)
  }
  // At the top the photo covers the whole screen, so there is nothing to draw.
  const animate = (): void => {
    if (window.scrollY > 0) draw()
    frame = requestAnimationFrame(animate)
  }
  const matchScheme = (): void => {
    const style = getComputedStyle(element)
    FLOW_COLORS.forEach((token, index) =>
      uniforms.colors.value[index].setStyle(style.getPropertyValue(token).trim())
    )
    draw()
  }
  const resizeObserver = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = element
    renderer.setSize(clientWidth, clientHeight, false)
    uniforms.height.value = clientHeight
    uniforms.startsAt.value = clientHeight
    draw()
  })

  resizeObserver.observe(element)
  matchScheme()
  const { signal } = listeners
  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', matchScheme, { signal })
  if (isStill) window.addEventListener('scroll', draw, { passive: true, signal })
  else animate()

  dispose = () => {
    resizeObserver.disconnect()
    ;[geometry, material, renderer].forEach((resource) => resource.dispose())
  }
})

onUnmounted(() => {
  listeners.abort()
  cancelAnimationFrame(frame)
  dispose()
})
</script>

<template>
  <canvas ref="canvas" class="flow-backdrop" aria-hidden="true" />
</template>

<style scoped>
.flow-backdrop {
  position: fixed;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
