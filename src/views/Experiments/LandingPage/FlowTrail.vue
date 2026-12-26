<script setup lang="ts">
import { useId } from 'vue'
import { stepState } from './stepPlayback'
import type { StepPlayback, TrailStretch } from './types'

interface Properties {
  /** One stretch per step, in order. */
  stretches: TrailStretch[]
  direction: 'across' | 'down'
  playback: StepPlayback
}

defineProps<Properties>()

const clipId = useId()
</script>

<template>
  <path v-for="{ path, from } in stretches" :key="path + from" class="flow-trail" :d="path" />
  <!-- Uncovering a line from one side also works where it bends or has gaps. -->
  <clipPath v-for="({ from, to }, index) in stretches" :id="`${clipId}-${index}`" :key="index">
    <rect
      class="flow-trail__stretch"
      :class="`flow-trail__stretch--${direction}`"
      :data-state="stepState(index, playback.explainedCount)"
      :x="direction === 'across' ? from : -10"
      :y="direction === 'across' ? -10 : from"
      :width="direction === 'across' ? to - from : '110%'"
      :height="direction === 'across' ? '110%' : to - from"
      :style="{
        animationDuration: `${playback.seconds}s`,
        animationPlayState: playback.isRunning ? 'running' : 'paused'
      }"
    />
  </clipPath>
  <g class="flow-trail__done">
    <g v-for="({ path }, index) in stretches" :key="index" :clip-path="`url(#${clipId}-${index})`">
      <path class="flow-trail__face" :d="path" />
      <path class="flow-trail__edge" :d="path" />
    </g>
  </g>
</template>

<style scoped>
.flow-trail,
.flow-trail__face,
.flow-trail__edge {
  fill: none;
  stroke: var(--color-foreground);
  stroke-width: var(--stroke-flow);
}

.flow-trail__done {
  filter: var(--shadow-flow);
}

.flow-trail__face {
  stroke: var(--color-done);
  stroke-width: var(--stroke-flow-trail);
}

/* Light catches the upper left edge, so the flat line reads as a shallow tube. */
.flow-trail__edge {
  stroke: var(--color-done-edge);
  stroke-width: var(--stroke-flow-edge);
  transform: translate(-1px, -1px);
}

.flow-trail__stretch {
  transform-box: fill-box;
  transform-origin: 0 0;
}

.flow-trail__stretch--across {
  --trail-start: scaleX(0);
}

.flow-trail__stretch--down {
  --trail-start: scaleY(0);
}

.flow-trail__stretch[data-state='waiting'] {
  transform: var(--trail-start);
}

.flow-trail__stretch[data-state='current'] {
  animation: flow-trail-run linear both;
}

@keyframes flow-trail-run {
  from {
    transform: var(--trail-start);
  }

  to {
    transform: none;
  }
}
</style>
