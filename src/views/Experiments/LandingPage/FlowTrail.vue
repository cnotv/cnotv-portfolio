<script setup lang="ts">
import { computed, useId } from 'vue'
import { stepState } from './stepPlayback'
import type { StepPlayback, TrailStretch } from './types'

interface Properties {
  /** The line into each step after the first, in order. */
  stretches: TrailStretch[]
  playback: StepPlayback
}

const properties = defineProps<Properties>()

const maskId = useId()

// Drawn last to first, so where lines meet the finished ones lie on top.
const parts = computed(() =>
  properties.stretches
    .map((paths, index) => ({
      paths,
      state: stepState(index + 1, properties.playback.explainedCount)
    }))
    .reverse()
)
</script>

<template>
  <g v-for="({ paths, state }, index) in parts" :key="index" class="flow-trail" :data-state="state">
    <!-- One path, because separate ones would look bolder where they overlap. -->
    <path class="flow-trail__line" :d="paths.join(' ')" />
    <template v-if="state === 'current'">
      <!-- The dots stay where they are and a mask uncovers them, so they light up one by one. -->
      <mask :id="maskId" maskUnits="userSpaceOnUse" x="-60" y="-60" width="150%" height="150%">
        <path
          v-for="path in paths"
          :key="path"
          class="flow-trail__reveal"
          :d="path"
          pathLength="1"
          :style="{
            animationDuration: `${playback.seconds}s`,
            animationPlayState: playback.isRunning ? 'running' : 'paused'
          }"
        />
      </mask>
      <g :mask="`url(#${maskId})`">
        <path class="flow-trail__lit" :d="paths.join(' ')" />
      </g>
    </template>
  </g>
</template>

<style scoped>
.flow-trail__line,
.flow-trail__lit,
.flow-trail__reveal {
  fill: none;
  stroke: var(--color-foreground);
  stroke-width: var(--stroke-flow);
}

[data-state='explained'] .flow-trail__line,
.flow-trail__lit {
  stroke: var(--color-done);
  stroke-width: var(--stroke-flow-trail);
}

/* Dashes without length and with round ends are dots. */
[data-state='current'] .flow-trail__line,
.flow-trail__lit {
  stroke-dasharray: var(--stroke-flow-dots);
  stroke-linecap: round;
}

[data-state='current'] .flow-trail__line {
  stroke: var(--color-border);
  stroke-width: var(--stroke-flow-trail);
}

/* The paths are written from the stop backwards, so uncovering starts at their end. */
.flow-trail__reveal {
  stroke: white;
  stroke-width: var(--stroke-flow-reveal);
  stroke-dasharray: 1 1;
  animation: flow-trail-reveal linear both;
}

@keyframes flow-trail-reveal {
  from {
    stroke-dashoffset: -1;
  }

  to {
    stroke-dashoffset: 0;
  }
}
</style>
