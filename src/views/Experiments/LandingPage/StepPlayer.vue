<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import StepList from './StepList.vue'
import { STEP_PLAY_AREA } from './config'
import { readingSeconds } from './stepReading'
import type { WorkStep } from './types'

interface Properties {
  steps: WorkStep[]
  /** Columns of the plain list that takes over when motion is reduced. */
  columns: 2 | 4
}

const properties = defineProps<Properties>()

const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const player = ref<HTMLElement | null>(null)
/** How many steps are explained, which is also the index of the one being explained. */
const explainedCount = ref(0)
const isOnScreen = ref(false)
const isPaused = ref(false)

const isFinished = computed(() => explainedCount.value === properties.steps.length)
const shownIndex = computed(() => Math.min(explainedCount.value, properties.steps.length - 1))
const isRunning = computed(() => isOnScreen.value && !isPaused.value && !isFinished.value)
const controlLabel = computed(() => {
  if (isFinished.value) return 'Replay'
  return isPaused.value ? 'Play' : 'Pause'
})

const stepState = (index: number): 'explained' | 'current' | 'waiting' => {
  if (index < explainedCount.value) return 'explained'
  return index === explainedCount.value ? 'current' : 'waiting'
}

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
  if (!player.value) return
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
  <StepList v-if="isStill" :steps="steps" :columns="columns" />
  <div v-else ref="player" class="step-player" :class="{ 'step-player--running': isRunning }">
    <ol
      class="step-player__steps"
      :style="{ gridTemplateRows: `repeat(${steps.length}, auto) 1fr` }"
    >
      <li
        v-for="({ name, text }, index) in steps"
        :key="name"
        class="step-player__step"
        :data-state="stepState(index)"
      >
        <h3 class="step-player__name">
          <button
            class="step-player__pick"
            type="button"
            :aria-current="index === shownIndex ? 'step' : undefined"
            @click="explainedCount = index"
          >
            <svg class="step-player__icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle class="step-player__track" cx="12" cy="12" r="10" />
              <!-- The ring is the clock: when it has closed, the step is explained. -->
              <circle
                class="step-player__ring"
                cx="12"
                cy="12"
                r="10"
                pathLength="1"
                :style="{ animationDuration: `${readingSeconds(text)}s` }"
                @animationend="explainedCount = index + 1"
              />
              <path class="step-player__check" d="M7.5,12.5 L10.75,15.75 L16.5,9" pathLength="1" />
            </svg>
            {{ name }}
          </button>
        </h3>
        <!-- The other texts are only transparent, so search engines and screen readers get them all. -->
        <p class="step-player__text" :class="{ 'step-player__text--shown': index === shownIndex }">
          {{ text }}
        </p>
      </li>
    </ol>
    <button class="step-player__control" type="button" @click="control">{{ controlLabel }}</button>
  </div>
</template>

<style scoped>
.step-player {
  display: grid;
  gap: var(--spacing-8);
  justify-items: start;
}

.step-player__steps {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: var(--spacing-3) var(--spacing-12);
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step-player__step {
  display: contents;
}

.step-player__name {
  grid-column: 1;
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--font-size-step);
  font-weight: 400;
  line-height: var(--line-height-display);
}

.step-player__pick,
.step-player__control {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.step-player__pick {
  display: flex;
  gap: var(--spacing-4);
  align-items: center;
  color: var(--color-muted-foreground);
  transition: color var(--transition-step);
}

.step-player__pick[aria-current],
.step-player__pick:hover {
  color: var(--color-foreground);
}

.step-player__pick:focus-visible,
.step-player__control:focus-visible {
  outline: 2px solid currentcolor;
  outline-offset: 0.25em;
}

.step-player__icon {
  flex: none;
  width: var(--size-step-icon);
  height: var(--size-step-icon);
  fill: none;
  stroke-width: var(--stroke-step);
}

.step-player__track {
  stroke: var(--color-border);
}

/* Both start at the top and are drawn by moving the gap in their dashes along. */
.step-player__ring,
.step-player__check {
  stroke: var(--color-done);
  stroke-dasharray: 1 1;
  stroke-dashoffset: 1;
}

.step-player__ring {
  transform: rotate(-90deg);
  transform-origin: center;
}

.step-player__check {
  visibility: hidden;
  stroke-linecap: round;
  stroke-linejoin: round;
}

[data-state='current'] .step-player__ring {
  animation: step-player-load linear paused both;
}

.step-player--running [data-state='current'] .step-player__ring {
  animation-play-state: running;
}

[data-state='explained'] .step-player__ring {
  stroke-dashoffset: 0;
}

[data-state='explained'] .step-player__check {
  visibility: visible;
  stroke-dashoffset: 0;
  transition: stroke-dashoffset var(--transition-step);
}

.step-player__text {
  grid-row: 1 / -1;
  grid-column: 2;
  max-width: var(--width-lead-wide);
  margin: 0;
  font-size: var(--font-size-lead);
  opacity: 0;
  transform: translateY(var(--spacing-5));
  pointer-events: none;
  user-select: none;
}

.step-player__text--shown {
  opacity: 1;
  transform: none;
  transition:
    opacity var(--transition-step),
    transform var(--transition-step);
  pointer-events: auto;
  user-select: auto;
}

.step-player__control {
  font-weight: 600;
}

.step-player__control:hover {
  text-decoration: underline;
  text-underline-offset: 0.25em;
}

@keyframes step-player-load {
  to {
    stroke-dashoffset: 0;
  }
}

@media (width < 600px) {
  .step-player__steps {
    grid-template-columns: minmax(0, 1fr);
  }

  .step-player__text {
    grid-row: -2 / -1;
    grid-column: 1;
    margin-top: var(--spacing-5);
  }
}
</style>
