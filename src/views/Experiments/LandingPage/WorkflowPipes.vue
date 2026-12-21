<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { assetsRelease, disposeScene } from '@webgamekit/threejs'
import LcdScreen from './LcdScreen.vue'
import { getScreenRect } from './cityStage'
import {
  createPipeWorksStage,
  fitPipeWorksCamera,
  getStationLabels,
  getMarkerLabels,
  pickStation,
  movePipeWorks
} from './pipeWorksStage'
import {
  PIPE_STATIONS,
  PIPE_LANES,
  PIPE_IDLE_TITLE,
  PIPE_IDLE_LINE,
  PIPE_HERE_STATION,
  PIPE_HERE_LABEL,
  PIPE_LOGO_MODEL
} from './config'
import type { PipeWorksStage, CanvasLabel, CanvasRect } from './types'

const MILLISECONDS_PER_SECOND = 1000
const PERCENT = 100

const canvas = ref<HTMLCanvasElement | null>(null)
const hovered = ref<string | null>(null)
const hoveredStation = computed(() => PIPE_STATIONS.find(({ id }) => id === hovered.value))
const stationLabels = ref<CanvasLabel[]>([])
const markerLabels = ref<CanvasLabel[]>([])
const screenRect = ref<CanvasRect | null>(null)
// Upright, the loop is too narrow for the pipe markers; the paint still tells the workflows apart.
const isTall = ref(false)
const laneTitles = Object.fromEntries(PIPE_LANES.map(({ id, title }) => [id, title]))

const toPlacement = (label: CanvasLabel | undefined) =>
  label ? { left: `${label.left * PERCENT}%`, top: `${label.top * PERCENT}%` } : undefined

let stage: PipeWorksStage | null = null
let frameId = 0
let isOnScreen = false
let resizeObserver: ResizeObserver | null = null
let visibilityObserver: IntersectionObserver | null = null
const startedAt = performance.now()
const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The pipes flow only while they are on screen; with motion reduced they stand still and are
// drawn again only when something changes.
const renderFrame = (): void => {
  if (!stage) return
  const seconds = isStill ? 0 : (performance.now() - startedAt) / MILLISECONDS_PER_SECOND
  movePipeWorks(stage, seconds, hovered.value)
  stage.renderer.render(stage.scene, stage.camera)
  frameId = isOnScreen && !isStill ? requestAnimationFrame(renderFrame) : 0
}

const requestRender = (): void => {
  if (!frameId) frameId = requestAnimationFrame(renderFrame)
}

const resizeStage = (): void => {
  if (!stage || !canvas.value) return
  const { clientWidth, clientHeight } = canvas.value
  stage.renderer.setSize(clientWidth, clientHeight, false)
  fitPipeWorksCamera(stage, clientWidth / clientHeight)
  isTall.value = clientWidth < clientHeight
  stationLabels.value = getStationLabels(stage)
  markerLabels.value = getMarkerLabels(stage)
  screenRect.value = getScreenRect(stage.camera, stage.screen)
  requestRender()
}

const onPointerMove = (event: PointerEvent): void => {
  if (!stage) return
  const station = pickStation(stage, event.clientX, event.clientY)
  if (station === hovered.value) return
  hovered.value = station
  requestRender()
}

const onPointerLeave = (): void => {
  hovered.value = null
  requestRender()
}

onMounted(async () => {
  if (!canvas.value) return
  stage = await createPipeWorksStage(canvas.value)
  // The component can unmount while the logo loads, taking the canvas with it.
  if (!canvas.value) return
  resizeObserver = new ResizeObserver(resizeStage)
  resizeObserver.observe(canvas.value)
  visibilityObserver = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting
    if (isOnScreen) requestRender()
  })
  visibilityObserver.observe(canvas.value)
  resizeStage()
})

onUnmounted(() => {
  cancelAnimationFrame(frameId)
  resizeObserver?.disconnect()
  visibilityObserver?.disconnect()
  if (stage) disposeScene(stage.renderer, stage.scene)
  stage = null
  assetsRelease(`${import.meta.env.BASE_URL}${PIPE_LOGO_MODEL}`)
})
</script>

<template>
  <section class="workflow-pipes" aria-labelledby="pipes-title">
    <!-- The control panel's display carries the section; its name stays for screen readers. -->
    <h2 id="pipes-title" class="sr-only">{{ PIPE_IDLE_TITLE }}</h2>
    <p class="sr-only">{{ PIPE_IDLE_LINE }}</p>
    <div class="workflow-pipes__stage">
      <canvas
        ref="canvas"
        class="workflow-pipes__canvas"
        :class="{ 'workflow-pipes__canvas--pointing': hovered }"
        role="img"
        aria-label="A loop of plumbing carrying every change to this page, from an issue to the live site and back"
        @pointermove="onPointerMove"
        @pointerdown="onPointerMove"
        @pointerleave="onPointerLeave"
      />
      <LcdScreen
        v-if="screenRect"
        :rect="screenRect"
        :title="hoveredStation?.title ?? PIPE_IDLE_TITLE"
        :line="hoveredStation?.line ?? PIPE_IDLE_LINE"
        :describing="Boolean(hoveredStation)"
      />
      <ol class="workflow-pipes__stations">
        <li
          v-for="(station, index) in PIPE_STATIONS"
          :key="station.id"
          class="workflow-pipes__station"
          :class="[
            `workflow-pipes__station--${stationLabels[index]?.side ?? 'below'}`,
            { 'workflow-pipes__station--hovered': hovered === station.id }
          ]"
          :style="toPlacement(stationLabels[index])"
        >
          <template v-if="stationLabels[index]">
            <span class="workflow-pipes__station-title" aria-hidden="true">{{
              station.title
            }}</span>
            <span
              v-if="station.id === PIPE_HERE_STATION"
              class="workflow-pipes__here"
              aria-hidden="true"
            >
              {{ PIPE_HERE_LABEL }}
            </span>
          </template>
          <span class="sr-only">
            {{ station.title }}, {{ laneTitles[station.lane] }}: {{ station.line }}
          </span>
        </li>
      </ol>
      <ul v-show="!isTall" class="workflow-pipes__markers" aria-hidden="true">
        <li
          v-for="(lane, index) in PIPE_LANES"
          v-show="markerLabels[index]"
          :key="lane.id"
          class="workflow-pipes__marker"
          :style="toPlacement(markerLabels[index])"
        >
          {{ lane.title }}
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
/* Positioned so it paints over the contour map behind the content, like the sections above. */
.workflow-pipes {
  position: relative;
}

/* The labels and the display are placed in fractions of the canvas, so this box is the canvas's. */
.workflow-pipes__stage {
  position: relative;
}

/* App.vue positions every canvas absolutely for full-screen scenes; this one sits in the flow. */
.workflow-pipes__canvas {
  position: relative;
  display: block;
  width: 100%;
  height: clamp(18rem, 44vw, 34rem);
  touch-action: pan-y;
}

/* A phone held upright turns the loop to run down the screen, so the canvas grows tall. */
@media (orientation: portrait) and (width <= 640px) {
  .workflow-pipes__canvas {
    height: clamp(24rem, 115vw, 40rem);
  }
}

.workflow-pipes__canvas--pointing {
  cursor: pointer;
}

.workflow-pipes__stations,
.workflow-pipes__markers {
  margin: 0;
  padding: 0;
  list-style: none;
}

.workflow-pipes__station,
.workflow-pipes__marker {
  position: absolute;
  font-family: var(--font-mono);
  text-transform: uppercase;
  white-space: nowrap;
  pointer-events: none;
}

/* Over a fixture on the far side of the loop, under one on the near side, beside one at an end. */
.workflow-pipes__station {
  display: grid;
  justify-items: center;
  color: var(--color-canvas-overlay-muted);
  font-size: var(--font-size-2xs);
  letter-spacing: 0.15em;
  text-shadow: var(--shadow-text-canvas-overlay);
}

.workflow-pipes__station--above {
  transform: translate(-50%, -100%);
}

.workflow-pipes__station--below {
  transform: translateX(-50%);
}

.workflow-pipes__station--left,
.workflow-pipes__station--right {
  max-width: var(--spacing-16);
  white-space: normal;
}

.workflow-pipes__station--left {
  justify-items: end;
  transform: translate(-100%, -50%);
  text-align: end;
}

.workflow-pipes__station--right {
  justify-items: start;
  transform: translateY(-50%);
  text-align: start;
}

.workflow-pipes__station--hovered {
  color: var(--color-canvas-overlay-accent);
}

.workflow-pipes__here {
  color: var(--color-canvas-overlay-accent);
  letter-spacing: 0.1em;
}

/* A marker stuck on the pipe, naming the workflow the pipe carries. */
.workflow-pipes__marker {
  transform: translate(-50%, -50%);
  padding: var(--spacing-0-5) var(--spacing-1-5);
  border: 1px solid var(--color-canvas-overlay-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-canvas-overlay-surface);
  color: var(--color-canvas-overlay-foreground);
  font-size: var(--font-size-2xs);
  letter-spacing: 0.12em;
}
</style>
