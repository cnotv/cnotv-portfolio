<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { assetsRelease, disposeScene } from '@webgamekit/threejs'
import { createPipeWorksStage, layoutPipeWorks, pickStation, movePipeWorks } from './pipeWorksStage'
import { getStationPlacements, getPipeFrame } from './pipeLayout'
import {
  PIPE_STATIONS,
  PIPE_LANES,
  PIPE_TITLE,
  PIPE_SUMMARY,
  PIPE_HERE_STATION,
  PIPE_HERE_LABEL,
  PIPE_LOGO_MODEL,
  PIPE_PIXELS_PER_UNIT,
  PIPE_NARROW_PIXELS_PER_UNIT,
  PIPE_NARROW_QUERY
} from './config'
import type { PipeWorksStage, PlacedCard } from './types'

const MILLISECONDS_PER_SECOND = 1000
const STEP_DIGITS = 2

const works = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const active = ref<string | null>(null)
const laneTitles = Object.fromEntries(PIPE_LANES.map(({ id, title }) => [id, title]))
// Each explanation places itself in the grid, one way on a wide page and another on a narrow one.
const cardStyles = getStationPlacements(PIPE_STATIONS).map(
  ({ wideRow, wideColumn, narrowRow }) => ({
    '--wide-row': wideRow,
    '--wide-column': wideColumn,
    '--narrow-row': narrowRow
  })
)
const toStep = (index: number) => String(index + 1).padStart(STEP_DIGITS, '0')

let stage: PipeWorksStage | null = null
let frameId = 0
let isOnScreen = false
let activatedAt = 0
let resizeObserver: ResizeObserver | null = null
let visibilityObserver: IntersectionObserver | null = null
const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const narrowPage = window.matchMedia(PIPE_NARROW_QUERY)

// The pipes are drawn once and stand still; only while a station is pointed at, on screen and
// with motion allowed, does it keep drawing to run that station's flow and moving part.
const renderFrame = (): void => {
  frameId = 0
  if (!stage) return
  const isMoving = Boolean(active.value) && isOnScreen && !isStill
  const seconds = isMoving ? (performance.now() - activatedAt) / MILLISECONDS_PER_SECOND : 0
  movePipeWorks(stage, seconds, active.value)
  stage.renderer.render(stage.scene, stage.camera)
  if (isMoving) frameId = requestAnimationFrame(renderFrame)
}

const requestRender = (): void => {
  if (!frameId) frameId = requestAnimationFrame(renderFrame)
}

const setActive = (id: string | null): void => {
  if (id === active.value) return
  active.value = id
  activatedAt = performance.now()
  requestRender()
}

const measureCards = (element: HTMLElement): PlacedCard[] => {
  const origin = element.getBoundingClientRect()
  return [...element.querySelectorAll<HTMLElement>('[data-station]')].map((card) => {
    const { left, top, width, height } = card.getBoundingClientRect()
    return {
      id: card.dataset.station ?? '',
      left: left - origin.left,
      top: top - origin.top,
      width,
      height
    }
  })
}

// The pipes are fitted round the explanations, so they are built again whenever those move.
const layout = (): void => {
  if (!stage || !works.value) return
  const { clientWidth: width, clientHeight: height } = works.value
  const pixelsPerUnit = narrowPage.matches ? PIPE_NARROW_PIXELS_PER_UNIT : PIPE_PIXELS_PER_UNIT
  const frame = getPipeFrame(
    { width, height },
    measureCards(works.value),
    PIPE_STATIONS,
    pixelsPerUnit
  )
  stage = layoutPipeWorks(stage, width, height, frame, pixelsPerUnit)
  requestRender()
}

const onPointerMove = (event: PointerEvent): void => {
  if (stage) setActive(pickStation(stage, event.clientX, event.clientY))
}

onMounted(async () => {
  if (!canvas.value) return
  const created = await createPipeWorksStage(canvas.value)
  // The component can unmount while the logo loads, taking the canvas with it.
  if (!works.value) {
    disposeScene(created.renderer, created.scene)
    return
  }
  stage = created
  resizeObserver = new ResizeObserver(layout)
  resizeObserver.observe(works.value)
  visibilityObserver = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting
    if (isOnScreen) requestRender()
  })
  visibilityObserver.observe(works.value)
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
    <h2 id="pipes-title" class="sr-only">{{ PIPE_TITLE }}</h2>
    <p class="sr-only">{{ PIPE_SUMMARY }}</p>
    <div ref="works" class="workflow-pipes__works">
      <!-- The plumbing draws what the list below says, so it stays out of the reading order. -->
      <canvas
        ref="canvas"
        class="workflow-pipes__canvas"
        aria-hidden="true"
        @pointermove="onPointerMove"
        @pointerleave="setActive(null)"
      />
      <ol class="workflow-pipes__stations">
        <li
          v-for="(station, index) in PIPE_STATIONS"
          :key="station.id"
          :data-station="station.id"
          class="workflow-pipes__station"
          :class="[
            `workflow-pipes__station--${station.side}`,
            { 'workflow-pipes__station--active': active === station.id }
          ]"
          :style="cardStyles[index]"
          @pointerenter="setActive(station.id)"
          @pointerleave="setActive(null)"
        >
          <p class="workflow-pipes__lane">
            <span aria-hidden="true">{{ toStep(index) }}</span>
            {{ laneTitles[station.lane] }}
            <span v-if="station.id === PIPE_HERE_STATION" class="workflow-pipes__here">
              {{ PIPE_HERE_LABEL }}
            </span>
          </p>
          <h3 class="workflow-pipes__title">{{ station.title }}</h3>
          <p class="workflow-pipes__text">{{ station.text }}</p>
          <ol
            v-if="station.diagram"
            class="workflow-pipes__diagram"
            :aria-label="`${station.title}, step by step`"
          >
            <li
              v-for="(parts, partsIndex) in station.diagram"
              :key="partsIndex"
              class="workflow-pipes__diagram-step"
            >
              <span class="workflow-pipes__parts">
                <span v-for="part in parts" :key="part" class="workflow-pipes__part">
                  {{ part }}
                </span>
              </span>
            </li>
          </ol>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
/* Positioned so it paints over the contour map behind the content, like the sections above. */
.workflow-pipes {
  position: relative;
}

/* The gutters round the explanations are where the pipes run. */
.workflow-pipes__works {
  position: relative;
  padding: var(--spacing-20);
}

/* App.vue positions every canvas absolutely for full-screen scenes; this one covers the works. */
.workflow-pipes__canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  touch-action: pan-y;
}

/* Wide, the AI side's explanations climb the left column and the CI side's descend the right. */
.workflow-pipes__stations {
  position: relative;
  display: grid;
  margin: 0;
  padding: 0;
  grid-template-columns: 1fr 1fr;
  list-style: none;
  gap: var(--spacing-8) var(--spacing-16);
  pointer-events: none;
}

.workflow-pipes__station {
  display: grid;
  max-width: 28rem;
  padding: var(--spacing-4);
  border: 1px solid var(--color-canvas-overlay-border);
  border-radius: var(--radius-md);
  background-color: var(--color-canvas-overlay-surface);
  color: var(--color-canvas-overlay-foreground);
  pointer-events: auto;
  grid-column: var(--wide-column);
  grid-row: var(--wide-row);
  align-self: center;
  gap: var(--spacing-2);
  text-shadow: var(--shadow-text-canvas-overlay);
}

.workflow-pipes__station--left {
  justify-self: start;
}

.workflow-pipes__station--right {
  justify-self: end;
}

.workflow-pipes__station--top,
.workflow-pipes__station--bottom {
  justify-self: center;
}

.workflow-pipes__station--active {
  border-color: var(--color-canvas-overlay-accent);
}

/* Narrow, one column alternates between the two sides, each level with its own fixture. */
@media (width <= 640px) {
  .workflow-pipes__works {
    padding: var(--spacing-12);
  }

  .workflow-pipes__stations {
    grid-template-columns: 1fr;
    row-gap: var(--spacing-4);
  }

  .workflow-pipes__station {
    max-width: none;
    padding: var(--spacing-3);
    grid-column: 1;
    grid-row: var(--narrow-row);
    justify-self: stretch;
  }
}

.workflow-pipes__lane,
.workflow-pipes__title,
.workflow-pipes__text {
  margin: 0;
}

.workflow-pipes__lane {
  display: flex;
  color: var(--color-canvas-overlay-muted);
  font-family: var(--font-mono);
  font-size: var(--font-size-2xs);
  letter-spacing: 0.15em;
  text-transform: uppercase;
  gap: var(--spacing-2);
}

.workflow-pipes__here {
  color: var(--color-canvas-overlay-accent);
}

.workflow-pipes__title {
  font-family: var(--font-mono);
  font-size: var(--font-size-sm);
  font-weight: normal;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.workflow-pipes__station--active .workflow-pipes__title {
  color: var(--color-canvas-overlay-accent);
}

.workflow-pipes__text {
  font-size: var(--font-size-base);
  line-height: 1.5;
}

/* The steps in order, left to right. */
.workflow-pipes__diagram {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin: 0;
  padding: 0;
  list-style: none;
  gap: var(--spacing-2);
}

.workflow-pipes__diagram-step {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
}

.workflow-pipes__diagram-step + .workflow-pipes__diagram-step::before {
  color: var(--color-canvas-overlay-muted);
  content: '→' / '';
}

/* The parts of one step run side by side, so they stack. */
.workflow-pipes__parts {
  display: grid;
  justify-items: start;
  gap: var(--spacing-1);
}

/* Narrow, they wrap in a row instead, so a step stays short. */
@media (width <= 640px) {
  .workflow-pipes__parts {
    display: flex;
    flex-wrap: wrap;
  }
}

.workflow-pipes__part {
  padding: var(--spacing-0-5) var(--spacing-1-5);
  border: 1px solid var(--color-canvas-overlay-border);
  border-radius: var(--radius-sm);
  font-family: var(--font-mono);
  font-size: var(--font-size-2xs);
  letter-spacing: 0.08em;
}
</style>
