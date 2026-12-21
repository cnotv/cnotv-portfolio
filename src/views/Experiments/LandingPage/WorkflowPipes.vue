<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { disposeScene } from '@webgamekit/threejs'
import {
  createPipeWorksStage,
  layoutPipeWorks,
  movePipeWorks,
  disposePipeWorks
} from './pipeWorksStage'
import { getStationPlacements, getPipeFrame, getPlaySeconds } from './pipeLayout'
import {
  PIPE_STATIONS,
  PIPE_TITLE,
  PIPE_SUMMARY,
  PIPE_PIXELS_PER_UNIT,
  PIPE_NARROW_PIXELS_PER_UNIT,
  PIPE_NARROW_QUERY
} from './config'
import type { PipeWorksStage, PlacedCard } from './types'

const MILLISECONDS_PER_SECOND = 1000
/** A step starts once this share of its explanation has scrolled into view. */
const PLAY_THRESHOLD = 0.6

const works = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
// Each explanation places itself in the grid, one way on a wide page and another on a narrow one.
const cardStyles = getStationPlacements(PIPE_STATIONS).map(
  ({ wideRow, wideColumn, narrowRow }) => ({
    '--wide-row': wideRow,
    '--wide-column': wideColumn,
    '--narrow-row': narrowRow
  })
)

let stage: PipeWorksStage | null = null
let fontFamily = ''
let frameId = 0
let frameTime = 0
let playingUntil = 0
let isOnScreen = false
let resizeObserver: ResizeObserver | null = null
let visibilityObserver: IntersectionObserver | null = null
let stepObserver: IntersectionObserver | null = null
const startedAt = new Map<string, number>()
const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const narrowPage = window.matchMedia(PIPE_NARROW_QUERY)

// With reduced motion every station shows as long since played: full of liquid and settled.
const secondsSince = (stationId: string): number | undefined => {
  if (isStill) return Number.POSITIVE_INFINITY
  const started = startedAt.get(stationId)
  return started === undefined ? undefined : (frameTime - started) / MILLISECONDS_PER_SECOND
}

// The pipes are drawn once and stand still; only while a station plays, on screen, does it keep
// drawing, and it stops once the station's liquid and moving part have settled.
const renderFrame = (time: number): void => {
  frameId = 0
  if (!stage) return
  frameTime = time
  movePipeWorks(stage, secondsSince)
  stage.renderer.render(stage.scene, stage.camera)
  if (isOnScreen && frameTime < playingUntil) frameId = requestAnimationFrame(renderFrame)
}

const requestRender = (): void => {
  if (!frameId) frameId = requestAnimationFrame(renderFrame)
}

// Each station plays once, the first time its explanation scrolls into view.
const playStation = (stationId: string): void => {
  if (!stage || isStill || startedAt.has(stationId)) return
  const now = performance.now()
  startedAt.set(stationId, now)
  playingUntil = Math.max(
    playingUntil,
    now + getPlaySeconds(stage.schedule, stationId) * MILLISECONDS_PER_SECOND
  )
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
  stage = layoutPipeWorks(stage, { width, height, frame, pixelsPerUnit, fontFamily })
  requestRender()
}

onMounted(async () => {
  if (!works.value) return
  fontFamily = getComputedStyle(works.value).getPropertyValue('--font-mono').trim()
  // The signs are lettered on a canvas, which only uses a font once it has loaded.
  await document.fonts.load(`1em ${fontFamily}`).catch(() => [])
  if (!works.value || !canvas.value) return
  stage = createPipeWorksStage(canvas.value)
  layout()
  resizeObserver = new ResizeObserver(layout)
  resizeObserver.observe(works.value)
  visibilityObserver = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting
    if (isOnScreen) requestRender()
  })
  visibilityObserver.observe(works.value)
  stepObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        if (isIntersecting && target instanceof HTMLElement && target.dataset.station) {
          playStation(target.dataset.station)
        }
      }),
    { threshold: PLAY_THRESHOLD }
  )
  works.value.querySelectorAll('[data-station]').forEach((card) => stepObserver?.observe(card))
})

onUnmounted(() => {
  cancelAnimationFrame(frameId)
  resizeObserver?.disconnect()
  visibilityObserver?.disconnect()
  stepObserver?.disconnect()
  if (stage) {
    disposePipeWorks(stage)
    disposeScene(stage.renderer, stage.scene)
  }
  stage = null
})
</script>

<template>
  <section class="workflow-pipes" aria-labelledby="pipes-title">
    <h2 id="pipes-title" class="sr-only">{{ PIPE_TITLE }}</h2>
    <p class="sr-only">{{ PIPE_SUMMARY }}</p>
    <div ref="works" class="workflow-pipes__works">
      <!-- The plumbing draws what the list below says, so it stays out of the reading order. -->
      <canvas ref="canvas" class="workflow-pipes__canvas" aria-hidden="true" />
      <ol class="workflow-pipes__stations">
        <li
          v-for="(station, index) in PIPE_STATIONS"
          :key="station.id"
          :data-station="station.id"
          class="workflow-pipes__station"
          :class="`workflow-pipes__station--${station.side}`"
          :style="cardStyles[index]"
        >
          <!-- The metal sign over the explanation shows the name. -->
          <h3 class="sr-only">{{ station.title }}</h3>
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
/* Positioned so it paints over the contour map behind the content, like the sections around it. */
.workflow-pipes {
  position: relative;
}

/* The gutters either side of the explanations are where the side pipes run. */
.workflow-pipes__works {
  position: relative;
  padding-inline: var(--spacing-20);
}

/* App.vue positions every canvas absolutely for full-screen scenes; this one covers the works. */
.workflow-pipes__canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

/*
 * One screen a row: wide, the pull request spans the first, then each pairs an AI step on the
 * left with a CI step on the right, and Sentry spans the last.
 */
.workflow-pipes__stations {
  position: relative;
  display: grid;
  margin: 0;
  padding: 0;
  grid-auto-rows: minmax(100svh, auto);
  grid-template-columns: 1fr 1fr;
  list-style: none;
  column-gap: var(--spacing-16);
}

.workflow-pipes__station {
  display: grid;
  max-width: 28rem;
  padding: var(--spacing-4);
  border: 1px solid var(--color-canvas-overlay-border);
  border-radius: var(--radius-md);
  background-color: var(--color-canvas-overlay-surface);
  color: var(--color-canvas-overlay-foreground);
  grid-column: var(--wide-column);
  grid-row: var(--wide-row);
  align-self: center;
  gap: var(--spacing-3);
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

/* Narrow, one step a screen, alternating between the two sides. */
@media (width <= 640px) {
  .workflow-pipes__works {
    padding-inline: var(--spacing-12);
  }

  .workflow-pipes__stations {
    grid-template-columns: 1fr;
  }

  .workflow-pipes__station {
    max-width: none;
    padding: var(--spacing-3);
    grid-column: 1;
    grid-row: var(--narrow-row);
    justify-self: stretch;
  }
}

.workflow-pipes__text {
  margin: 0;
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
