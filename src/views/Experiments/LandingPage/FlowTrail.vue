<script setup lang="ts">
import { useId } from 'vue'
import { stepState } from './stepPlayback'
import type { StepPlayback, TrailStretch } from './types'

interface Properties {
  /** The diagram's line, drawn once more in green. */
  path: string
  /** One stretch per step, in order. */
  stretches: TrailStretch[]
  direction: 'across' | 'down'
  playback: StepPlayback
}

defineProps<Properties>()

const clipId = useId()
</script>

<template>
  <!-- Uncovering the line from one side also works where it splits into branches or has gaps. -->
  <clipPath :id="clipId">
    <rect
      v-for="({ from, to }, index) in stretches"
      :key="from"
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
  <path class="flow-trail" :d="path" :clip-path="`url(#${clipId})`" />
</template>

<style scoped>
.flow-trail {
  fill: none;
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
