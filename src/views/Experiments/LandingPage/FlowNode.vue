<script setup lang="ts">
import { computed } from 'vue'
import { stepState } from './stepPlayback'
import type { StepPlayback, StepState } from './types'

interface Properties {
  x: number
  y: number
  /** The step this stop belongs to: before the first it is always reached, after the last when all are. */
  step: number
  /** What the stop is called when it can be picked. */
  label?: string
  playback: StepPlayback
  /** The last stop of a workflow is solid until it is reached. */
  isEnd?: boolean
}

const properties = defineProps<Properties>()

const state = computed<StepState>(() => {
  const { step, playback } = properties
  if (step < playback.stepCount) return stepState(step, playback.explainedCount)
  return playback.explainedCount === playback.stepCount ? 'explained' : 'waiting'
})
const pick = computed(() => (properties.label ? properties.playback.pick : undefined))
</script>

<template>
  <g
    class="flow-node"
    :class="{ 'flow-node--pickable': pick }"
    :transform="`translate(${x},${y})`"
    :data-state="state"
    :role="pick && 'button'"
    :tabindex="pick && 0"
    :aria-label="pick && label"
    :aria-current="pick && state === 'current' ? 'step' : undefined"
    @click="pick?.(step)"
    @keydown.enter.space.prevent="pick?.(step)"
  >
    <circle v-if="pick" class="flow-node__reach" r="17" />
    <circle class="flow-node__stop" :class="{ 'flow-node__stop--end': isEnd }" r="9" />
    <circle
      v-if="state === 'current'"
      class="flow-node__loader"
      r="9"
      pathLength="1"
      :style="{ animationPlayState: playback.isRunning ? 'running' : 'paused' }"
    />
    <template v-if="state === 'explained'">
      <circle class="flow-node__face" cy="0.9" r="9.3" />
      <path class="flow-node__check" d="M-4,1 L-1.25,3.75 L4,-2.5" pathLength="1" />
    </template>
  </g>
</template>

<style scoped>
.flow-node--pickable {
  cursor: pointer;
}

.flow-node:focus {
  outline: none;
}

.flow-node__reach {
  fill: transparent;
}

.flow-node:focus-visible .flow-node__reach {
  stroke: var(--color-foreground);
  stroke-width: var(--stroke-step);
}

.flow-node__stop {
  fill: var(--color-background);
  stroke: var(--color-foreground);
  stroke-width: var(--stroke-flow);
}

.flow-node__stop--end {
  fill: var(--color-foreground);
}

.flow-node--pickable:hover .flow-node__stop {
  stroke: var(--color-done);
  stroke-width: var(--stroke-step);
}

[data-state='current'] .flow-node__stop {
  fill: var(--color-background);
  stroke: var(--color-border);
  stroke-width: var(--stroke-step);
}

/* The lit rim shows above the face, and the shadow below it, so a reached stop is a shallow button. */
[data-state='explained'] .flow-node__stop {
  fill: var(--color-done-edge);
  stroke: var(--color-done-edge);
  filter: var(--shadow-flow);
}

.flow-node__face {
  fill: var(--color-done);
}

.flow-node__loader,
.flow-node__check {
  fill: none;
  stroke-width: var(--stroke-step);
}

.flow-node__loader {
  stroke: var(--color-loading);
  stroke-dasharray: 0.3 0.7;
  animation: flow-node-turn 1s linear infinite;
}

.flow-node__check {
  stroke: var(--color-done-foreground);
  stroke-dasharray: 1 1;
  stroke-linecap: round;
  stroke-linejoin: round;
  animation: flow-node-check var(--transition-step);
}

@keyframes flow-node-turn {
  to {
    transform: rotate(1turn);
  }
}

@keyframes flow-node-check {
  from {
    stroke-dashoffset: 1;
  }
}
</style>
