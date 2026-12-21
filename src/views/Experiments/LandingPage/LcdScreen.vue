<script setup lang="ts">
import { computed } from 'vue'
import type { CanvasRect } from './types'

const PERCENT = 100

const props = defineProps<{
  /** Where the blank screen in the scene sits on its canvas, which this display covers. */
  rect: CanvasRect
  title: string
  line: string
  /**
   * The line describes one part of the scene, whose own sign or label already names it, so the
   * title shows only where the screen is too small for the line.
   */
  describing?: boolean
}>()

const style = computed(() =>
  Object.fromEntries(
    Object.entries(props.rect).map(([edge, fraction]) => [edge, `${fraction * PERCENT}%`])
  )
)
</script>

<template>
  <!-- Laid over the blank screen in the scene, so its text stays sharp. -->
  <div class="lcd-screen" :style="style" aria-hidden="true">
    <!-- Keyed on the text so the typing effect replays for every new one. -->
    <div :key="`${title} ${line}`" class="lcd-screen__display">
      <p class="lcd-screen__title" :class="{ 'lcd-screen__title--describing': describing }">
        {{ title }}
      </p>
      <p class="lcd-screen__line" :class="{ 'lcd-screen__line--describing': describing }">
        {{ line }}
      </p>
    </div>
  </div>
</template>

<style scoped>
/* An LED display on a screen in the scene: the model's own frame is its bezel. */
.lcd-screen {
  position: absolute;
  container-type: size;
  pointer-events: none;
}

.lcd-screen__display {
  display: flex;
  height: 100%;
  flex-direction: column;
  justify-content: center;
  padding: 0 var(--spacing-4);
  background-color: var(--color-lcd-surface);
  background-image: var(--lcd-scanlines);
  font-family: var(--font-mono);
  text-align: center;
  text-transform: uppercase;
  text-shadow: var(--shadow-lcd-glow);
}

.lcd-screen__title,
.lcd-screen__line {
  margin: 0;
}

.lcd-screen__title {
  color: var(--color-lcd-text);
  font-size: var(--font-size-lcd-title);
  letter-spacing: 0.12em;
}

.lcd-screen__line {
  margin-top: var(--spacing-1);
  color: var(--color-lcd-text);
  font-size: var(--font-size-lcd-line);
  letter-spacing: 0.08em;
  line-height: 1.5;
}

.lcd-screen__title--describing {
  display: none;
}

.lcd-screen__line--describing {
  margin-top: 0;
  font-size: var(--font-size-lcd-description);
}

@media (prefers-reduced-motion: no-preference) {
  .lcd-screen__title,
  .lcd-screen__line {
    animation: lcd-screen-type 0.7s steps(28) both;
  }

  .lcd-screen__line {
    animation-delay: 0.25s;
  }

  .lcd-screen__line--describing {
    animation-delay: 0s;
  }
}

@keyframes lcd-screen-type {
  from {
    clip-path: inset(0 100% 0 0);
  }

  to {
    clip-path: inset(0);
  }
}

/* On a phone the screen is too small for a sentence and the signs are too small to read, so it
   shows the name instead, larger. */
@container (width < 15rem) {
  .lcd-screen__line {
    display: none;
  }

  .lcd-screen__title,
  .lcd-screen__title--describing {
    display: block;
    font-size: var(--font-size-lcd-title-compact);
  }
}
</style>
