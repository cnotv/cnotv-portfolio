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
  <g v-for="({ path }, index) in stretches" :key="index" :clip-path="`url(#${clipId}-${index})`">
    <path class="flow-trail__done" :d="path" />
  </g>
</template>

<style scoped>
.flow-trail,
.flow-trail__done {
  fill: none;
  stroke: var(--color-foreground);
  stroke-width: var(--stroke-flow);
}

.flow-trail__done {
  stroke: var(--color-done);
  stroke-width: var(--stroke-flow-trail);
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
