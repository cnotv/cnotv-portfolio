<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import StepList from './StepList.vue'
import { STEP_PLAY_AREA } from './config'
import { readingSeconds, scrollRoom, stepState } from './stepPlayback'
import { useImageBend } from './useImageBend'
import { useScrollBoost } from './useScrollBoost'
import type { PhaseStep, StepPlayback } from './types'

interface Properties {
  steps: PhaseStep[]
  /** On a phone, stands the image beside the end of the diagram instead of under the text. */
  hasImageBeside?: boolean
}

const properties = defineProps<Properties>()

defineSlots<{
  /** The workflow's diagram, which draws the playback. */
  diagram: (scope: { playback: StepPlayback }) => unknown
}>()

const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const track = ref<HTMLElement | null>(null)
const player = ref<HTMLElement | null>(null)
const images = ref<HTMLImageElement[]>([])
const bendCanvas = ref<HTMLCanvasElement | null>(null)
const { isBending, prepare, bend } = useImageBend(bendCanvas)
/** How many steps are explained, which is also the index of the one being explained. */
const explainedCount = ref(isStill ? properties.steps.length : 0)
const isOnScreen = ref(false)

const isFinished = computed(() => explainedCount.value === properties.steps.length)
const shownIndex = computed(() => Math.min(explainedCount.value, properties.steps.length - 1))
const isRunning = computed(() => isOnScreen.value && !isFinished.value)
const { pinnedPixels } = useScrollBoost({ track, player, isRunning })

// Once the steps are played, the rest of the way would only hold the page up. It is below the
// screen, so taking it away moves nothing in view.
const fullRoom = scrollRoom(properties.steps.map(({ text }) => text))
const room = ref(fullRoom)
watch(isFinished, (finished) => {
  room.value = finished ? pinnedPixels() : fullRoom
})

const pick = (step: number): void => {
  explainedCount.value = step
}

const playback = computed<StepPlayback>(() => ({
  explainedCount: explainedCount.value,
  isRunning: isRunning.value,
  seconds: readingSeconds(properties.steps[shownIndex.value].text),
  pick: isStill ? undefined : pick
}))

watch(
  shownIndex,
  (index, previousIndex) => {
    const [before, after] = [images.value[previousIndex], images.value[index]]
    if (before && after) bend(before, after, index > previousIndex ? 1 : -1)
  },
  { flush: 'post' }
)

let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!player.value || isStill) return
  observer = new IntersectionObserver(
    (entries) => {
      isOnScreen.value = entries.at(-1)?.isIntersecting ?? false
      if (isOnScreen.value) prepare()
    },
    { rootMargin: STEP_PLAY_AREA }
  )
  observer.observe(player.value)
})

onUnmounted(() => observer?.disconnect())
</script>

<template>
  <div
    ref="track"
    class="step-player"
    :class="{
      'step-player--pinned': !isStill,
      'step-player--image-beside': hasImageBeside
    }"
    :style="{ '--step-player-room': `${room}px` }"
  >
    <div ref="player" class="step-player__stage">
      <slot name="diagram" :playback="playback" />
      <StepList v-if="isStill" :steps="steps" :columns="4" />
      <div v-else class="step-player__panel" :class="{ 'step-player__panel--bending': isBending }">
        <ol class="step-player__steps">
          <!-- The other steps are only transparent, so search engines and screen readers get them all.
             The shown one is also the clock: its animation ends when the text can have been read. -->
          <li
            v-for="({ name, text, image }, index) in steps"
            :key="name"
            class="step-player__step"
            :class="{ 'step-player__step--shown': index === shownIndex }"
            :data-state="stepState(index, explainedCount)"
            :style="{
              animationDuration: `${readingSeconds(text)}s`,
              animationPlayState: isRunning ? 'running' : 'paused'
            }"
            @animationend="explainedCount = index + 1"
          >
            <h3 class="step-player__name">{{ name }}</h3>
            <p class="step-player__text">{{ text }}</p>
            <img
              ref="images"
              class="step-player__image"
              :src="image.src"
              :alt="image.alt"
              width="1200"
              height="900"
              loading="lazy"
            />
          </li>
        </ol>
        <canvas ref="bendCanvas" class="step-player__bend" aria-hidden="true" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.step-player__stage {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-12);
}

/* The diagram and its explanation share the screen, and stay on it until the page has scrolled the
   room below them. A screen lower than this can't hold both. */
@media (height >= 30rem) {
  /* Not padding, which a sticky box can't move into. */
  .step-player--pinned::after {
    display: block;
    height: var(--step-player-room);
    content: '';
  }

  .step-player--pinned .step-player__stage {
    position: sticky;
    top: calc((100svh - var(--height-step-player)) / 2);
    justify-content: center;
    box-sizing: border-box;
    height: var(--height-step-player);
    padding: var(--spacing-4) 0;
  }
}

.step-player__panel {
  position: relative;
  flex: none;
}

.step-player__steps {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* All in one cell, which is as tall as the longest, so nothing below moves. */
.step-player__step {
  display: grid;
  grid-area: 1 / 1;
  grid-template:
    'name image' auto
    'text image' 1fr / 1fr 1fr;
  gap: var(--spacing-3) var(--spacing-12);
  opacity: 0;
  pointer-events: none;
  user-select: none;
}

.step-player__step--shown {
  opacity: 1;
  transition: opacity var(--transition-step);
  pointer-events: auto;
  user-select: auto;
}

.step-player__step[data-state='current'] {
  animation: step-player-clock linear;
}

.step-player__name {
  grid-area: name;
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--font-size-project);
  font-weight: 400;
  line-height: var(--line-height-display);
}

.step-player__text {
  grid-area: text;
  margin: 0;
  font-size: var(--font-size-lead);
}

.step-player__image {
  grid-area: image;
  justify-self: end;
  width: min(100%, var(--width-step-image));
  height: auto;
}

/* The canvas stands in for the images while one bends into the next. */
.step-player__bend {
  position: absolute;
  visibility: hidden;
  pointer-events: none;
}

.step-player__panel--bending .step-player__bend {
  visibility: visible;
}

.step-player__panel--bending .step-player__image {
  opacity: 0;
}

/* Changes nothing: only its duration and its end matter. */
@keyframes step-player-clock {
  to {
    visibility: visible;
  }
}

@media (width < 900px) {
  .step-player__stage {
    gap: var(--spacing-4);
  }

  .step-player__step {
    grid-template:
      'name' auto
      'text' 1fr
      'image' auto / 1fr;
    gap: var(--spacing-1);
  }

  .step-player__name {
    font-size: var(--font-size-step);
  }

  .step-player__text {
    font-size: var(--font-size-body);
  }

  .step-player__image {
    justify-self: start;
    width: var(--width-step-image-narrow);
  }

  /* The end of the diagram leaves its right half free. */
  .step-player--image-beside .step-player__image {
    position: absolute;
    right: 0;
    bottom: calc(100% + var(--spacing-4));
    width: 45%;
    max-width: var(--width-step-image-beside);
  }
}
</style>
