<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import StepList from './StepList.vue'
import { STEP_PLAY_AREA } from './config'
import { readingSeconds, stepState } from './stepPlayback'
import type { StepPlayback, WorkStep } from './types'

interface Properties {
  steps: WorkStep[]
  /** Columns of the plain list that takes over when motion is reduced. */
  columns: 2 | 4
}

const properties = defineProps<Properties>()

defineSlots<{
  /** The workflow's diagram, which draws the playback. */
  diagram: (scope: { playback: StepPlayback }) => unknown
  /** Decoration beside the explanations. */
  aside?: () => unknown
}>()

const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const player = ref<HTMLElement | null>(null)
/** How many steps are explained, which is also the index of the one being explained. */
const explainedCount = ref(isStill ? properties.steps.length : 0)
const isOnScreen = ref(false)
const isPaused = ref(false)

const isFinished = computed(() => explainedCount.value === properties.steps.length)
const shownIndex = computed(() => Math.min(explainedCount.value, properties.steps.length - 1))
const isRunning = computed(() => isOnScreen.value && !isPaused.value && !isFinished.value)
const controlLabel = computed(() => {
  if (isFinished.value) return 'Replay'
  return isPaused.value ? 'Play' : 'Pause'
})

const playback = computed<StepPlayback>(() => ({
  explainedCount: explainedCount.value,
  isRunning: isRunning.value,
  seconds: readingSeconds(properties.steps[shownIndex.value].text)
}))

const control = (): void => {
  if (isFinished.value) {
    explainedCount.value = 0
    isPaused.value = false
    return
  }
  isPaused.value = !isPaused.value
}

let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!player.value || isStill) return
  observer = new IntersectionObserver(
    (entries) => {
      isOnScreen.value = entries.at(-1)?.isIntersecting ?? false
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
    <div class="step-player__body" :class="{ 'step-player__body--split': $slots.aside }">
      <StepList v-if="isStill" :steps="steps" :columns="columns" />
      <div v-else class="step-player__panel">
        <ol class="step-player__steps">
          <!-- The other steps are only transparent, so search engines and screen readers get them all.
               The shown one is also the clock: its animation ends when the text can have been read. -->
          <li
            v-for="({ name, text }, index) in steps"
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
          </li>
        </ol>
        <div class="step-player__controls">
          <button
            class="step-player__control"
            type="button"
            :disabled="shownIndex === 0"
            @click="explainedCount = shownIndex - 1"
          >
            Back
          </button>
          <button class="step-player__control" type="button" @click="control">
            {{ controlLabel }}
          </button>
          <button
            class="step-player__control"
            type="button"
            :disabled="isFinished"
            @click="explainedCount += 1"
          >
            Next
          </button>
        </div>
      </div>
      <slot name="aside" />
    </div>
  </div>
</template>

<style scoped>
.step-player,
.step-player__body {
  display: grid;
  gap: var(--spacing-12);
}

.step-player__body--split {
  grid-template-columns: 1fr 1fr;
  align-items: center;
}

.step-player__panel {
  display: grid;
  gap: var(--spacing-6);
  max-width: var(--width-lead-wide);
}

.step-player__steps {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* All in one cell, which is as tall as the longest, so nothing below moves. */
.step-player__step {
  grid-area: 1 / 1;
  opacity: 0;
  transform: translateY(var(--spacing-5));
  pointer-events: none;
  user-select: none;
}

.step-player__step--shown {
  opacity: 1;
  transform: none;
  transition:
    opacity var(--transition-step),
    transform var(--transition-step);
  pointer-events: auto;
  user-select: auto;
}

.step-player__step[data-state='current'] {
  animation: step-player-clock linear;
}

.step-player__name {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--font-size-project);
  font-weight: 400;
  line-height: var(--line-height-display);
}

.step-player__text {
  margin: var(--spacing-3) 0 0;
  font-size: var(--font-size-lead);
}

.step-player__controls {
  display: flex;
  gap: var(--spacing-6);
}

.step-player__control {
  padding: var(--spacing-1) 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.step-player__control:disabled {
  color: var(--color-muted-foreground);
  font-weight: 400;
  cursor: default;
}

.step-player__control:hover:enabled {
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
  /* Lets the explanation stick within the whole player instead of within its own row. */
  .step-player__body {
    display: contents;
  }

  /* The upright diagram fills a phone, so the explanation stays in view while it plays. */
  .step-player__panel {
    position: sticky;
    bottom: 0;
    padding: var(--spacing-4) 0;
    background: var(--color-background);
  }
}
</style>
