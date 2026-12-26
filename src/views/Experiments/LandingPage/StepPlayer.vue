<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import StepList from './StepList.vue'
import { STEP_PLAY_AREA } from './config'
import { readingSeconds, stepState } from './stepPlayback'
import { useImageBend } from './useImageBend'
import type { PhaseStep, StepPlayback } from './types'

const properties = defineProps<{ steps: PhaseStep[] }>()

defineSlots<{
  /** The workflow's diagram, which draws the playback. */
  diagram: (scope: { playback: StepPlayback }) => unknown
}>()

const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const player = ref<HTMLElement | null>(null)
const images = ref<HTMLImageElement[]>([])
const bendCanvas = ref<HTMLCanvasElement | null>(null)
const { isBending, prepare, bend } = useImageBend(bendCanvas)
/** How many steps are explained, which is also the index of the one being explained. */
const explainedCount = ref(isStill ? properties.steps.length : 0)
const isOnScreen = ref(false)
const isPaused = ref(false)

const isFinished = computed(() => explainedCount.value === properties.steps.length)
const shownIndex = computed(() => Math.min(explainedCount.value, properties.steps.length - 1))
const isRunning = computed(() => isOnScreen.value && !isPaused.value && !isFinished.value)
const pick = (step: number): void => {
  explainedCount.value = step
}

const playback = computed<StepPlayback>(() => ({
  stepCount: properties.steps.length,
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
  <div ref="player" class="step-player">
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
      <!-- What moves by itself for longer than five seconds has to be stoppable. -->
      <button
        class="step-player__control"
        :class="{ 'step-player__control--done': isFinished }"
        type="button"
        @click="isPaused = !isPaused"
      >
        {{ isPaused ? 'Play' : 'Pause' }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.step-player {
  display: grid;
  gap: var(--spacing-12);
}

.step-player__panel {
  position: relative;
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
  width: 100%;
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

.step-player__control {
  position: absolute;
  bottom: 0;
  left: 0;
  padding: var(--spacing-1) 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.step-player__control--done {
  visibility: hidden;
}

.step-player__control:hover {
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

.step-player__control:focus-visible {
  outline: 2px solid currentcolor;
  outline-offset: 0.25em;
}

/* Changes nothing: only its duration and its end matter. */
@keyframes step-player-clock {
  to {
    visibility: visible;
  }
}

@media (width < 900px) {
  /* The upright diagram fills a phone, so the explanation stays in view while it plays. */
  .step-player__panel {
    position: sticky;
    bottom: 0;
    padding: var(--spacing-4) 0;
    background: var(--color-background);
  }

  .step-player__step {
    grid-template:
      'name' auto
      'text' 1fr
      'image' auto / 1fr;
  }

  .step-player__image {
    width: var(--width-step);
  }

  .step-player__text {
    font-size: var(--font-size-body);
  }

  .step-player__control {
    position: static;
    margin-top: var(--spacing-3);
  }
}
</style>
