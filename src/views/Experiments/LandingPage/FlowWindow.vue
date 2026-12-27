<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FlowBox, FlowPoint, StepPlayback } from './types'

interface Properties {
  /** Describes the whole workflow to those who can't see the drawing. */
  description: string
  box: FlowBox
  /** Where the stop of each step is in the drawing, in order. */
  stops: FlowPoint[]
  playback: StepPlayback
}

const properties = defineProps<Properties>()

/** A stop reached with the keyboard, which may be outside the part a phone shows. */
const focusedStep = ref<number | null>(null)
const focusStop = ({ target }: FocusEvent): void => {
  const isStop = target instanceof SVGElement && target.matches(':focus-visible')
  focusedStep.value = isStop ? Number(target.dataset.step) : null
}
const leaveStop = (): void => {
  focusedStep.value = null
}
watch(() => properties.playback.explainedCount, leaveStop)

const position = computed(() => {
  const { stops, box, playback } = properties
  const step = focusedStep.value ?? playback.explainedCount
  const { x, y } = stops[Math.min(step, stops.length - 1)]
  return {
    '--flow-width': box.width,
    '--flow-height': box.height,
    '--flow-x': x - box.x,
    '--flow-y': y - box.y
  }
})
</script>

<template>
  <div class="flow-window" :style="position">
    <svg
      class="flow-window__drawing"
      :viewBox="`${box.x} ${box.y} ${box.width} ${box.height}`"
      preserveAspectRatio="xMinYMid"
      role="group"
      :aria-label="description"
      @focusin="focusStop"
      @focusout="leaveStop"
    >
      <slot />
    </svg>
  </div>
</template>

<style scoped>
/* Gives way when the screen is too low for the drawing and the explanation. */
.flow-window {
  display: flex;
  flex: 0 1 auto;
  min-height: 0;
}

.flow-window__drawing {
  display: block;
  width: 100%;
  min-height: 0;
  height: auto;
  overflow: visible;
}

/* A phone shows the part around the current step, up to the edges of the screen. */
@media (width < 900px) {
  .flow-window {
    display: block;
    flex: none;
    height: var(--height-flow-window);
    margin: 0 calc(-1 * var(--spacing-page));
    overflow: clip;
    container-type: size;
    mask: var(--mask-flow-window);
    mask-composite: intersect;
  }

  .flow-window__drawing {
    --drawing-width: calc(var(--flow-width) * var(--size-flow-unit));
    --drawing-height: calc(var(--flow-height) * var(--size-flow-unit));

    width: var(--drawing-width);
    height: var(--drawing-height);

    /* The stop is in the middle, except near the ends of the drawing. */
    translate: clamp(
        100cqw - var(--drawing-width) - var(--spacing-page),
        50cqw - var(--flow-x) * var(--size-flow-unit),
        var(--spacing-page)
      )
      clamp(100cqh - var(--drawing-height), 50cqh - var(--flow-y) * var(--size-flow-unit), 0px);
    transition: translate var(--transition-flow-window);
  }
}

/* Nothing plays, so the whole drawing is there to be swiped through. */
@media (width < 900px) and (prefers-reduced-motion: reduce) {
  .flow-window {
    height: auto;
    padding: 0 var(--spacing-page);
    overflow: auto hidden;
    container-type: normal;
    mask: none;
  }

  .flow-window__drawing {
    translate: none;
    transition: none;
  }
}
</style>
