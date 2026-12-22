<script setup lang="ts">
import type { WorkStep } from './types'

interface Properties {
  steps: WorkStep[]
  /** Two columns sit beside a text; three or four span the page. */
  columns: 2 | 3 | 4
}

defineProps<Properties>()
</script>

<template>
  <ol class="step-list" :class="`step-list--${columns}`">
    <li v-for="{ name, text } in steps" :key="name">
      <h3 class="step-list__name">{{ name }}</h3>
      <p class="step-list__text">{{ text }}</p>
    </li>
  </ol>
</template>

<style scoped>
.step-list {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step-list--2 {
  grid-template-columns: repeat(auto-fit, minmax(min(var(--width-step), 100%), 1fr));
  gap: var(--spacing-24) var(--spacing-12);
}

.step-list--3 {
  grid-template-columns: repeat(3, 1fr);
  gap: var(--spacing-12);
}

.step-list--4 {
  grid-template-columns: repeat(4, 1fr);
  gap: var(--spacing-8);
}

.step-list__name {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--font-size-step);
  font-weight: 400;
  line-height: var(--line-height-display);
}

.step-list__text {
  margin: var(--spacing-3) 0 0;
  color: var(--color-muted-foreground);
}

@media (width < 900px) {
  .step-list--2,
  .step-list--3,
  .step-list--4 {
    grid-template-columns: repeat(auto-fit, minmax(min(var(--width-step), 100%), 1fr));
    gap: var(--spacing-12) var(--spacing-8);
  }
}
</style>
