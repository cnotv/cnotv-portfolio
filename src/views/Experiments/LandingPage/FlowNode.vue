<script setup lang="ts">
import { computed } from 'vue'
import { stepState } from './stepPlayback'
import type { StepPlayback, StepState } from './types'

interface Properties {
  x: number
  y: number
  /** The step this stop belongs to. */
  step: number
  label: string
  playback: StepPlayback
  /** The last stop of a workflow is solid until it is reached. */
  isEnd?: boolean
}

const properties = defineProps<Properties>()

const state = computed<StepState>(() =>
  stepState(properties.step, properties.playback.explainedCount)
)
const pick = computed(() => properties.playback.pick)
</script>

<template>
  <g
    class="flow-node"
    :class="{ 'flow-node--pickable': pick }"
    :transform="`translate(${x},${y})`"
    :data-state="state"
    :data-step="step"
    :role="pick && 'button'"
    :tabindex="pick && 0"
    :aria-label="pick && label"
    :aria-current="pick && state === 'current' ? 'step' : undefined"
    @click="pick?.(step)"
    @keydown.enter.space.prevent="pick?.(step)"
  >
    <circle v-if="pick" class="flow-node__reach" />
    <circle class="flow-node__stop" :class="{ 'flow-node__stop--end': isEnd }" r="9" />
    <circle
      v-if="state === 'current'"
      class="flow-node__loader"
      r="9"
      pathLength="1"
      :style="{ animationPlayState: playback.isRunning ? 'running' : 'paused' }"
    />
    <path
      v-if="state === 'explained'"
      class="flow-node__check"
      d="M-4,1 L-1.25,3.75 L4,-2.5"
      pathLength="1"
    />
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
  r: var(--radius-flow-reach);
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

[data-state='explained'] .flow-node__stop {
  fill: var(--color-done);
  stroke: var(--color-done);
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
