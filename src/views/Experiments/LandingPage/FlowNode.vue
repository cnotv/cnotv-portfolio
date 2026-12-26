<script setup lang="ts">
import type { StepState } from './types'

interface Properties {
  x: number
  y: number
  state: StepState
  isRunning: boolean
  /** The last stop of a workflow is solid until it is reached. */
  isEnd?: boolean
}

defineProps<Properties>()
</script>

<template>
  <g :transform="`translate(${x},${y})`" :data-state="state">
    <circle class="flow-node__stop" :class="{ 'flow-node__stop--end': isEnd }" r="9" />
    <circle
      v-if="state === 'current'"
      class="flow-node__loader"
      r="9"
      pathLength="1"
      :style="{ animationPlayState: isRunning ? 'running' : 'paused' }"
    />
    <path
      v-if="state === 'explained'"
      class="flow-node__check"
      d="M-4,0.5 L-1.25,3.25 L4,-3"
      pathLength="1"
    />
  </g>
</template>

<style scoped>
.flow-node__stop {
  fill: var(--color-background);
  stroke: var(--color-foreground);
  stroke-width: var(--stroke-flow);
  transition: fill var(--transition-step);
}

.flow-node__stop--end {
  fill: var(--color-foreground);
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
  stroke: var(--color-done);
  stroke-dasharray: 0.3 0.7;
  animation: flow-node-turn 1s linear infinite;
}

.flow-node__check {
  stroke: var(--color-background);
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
