<script setup lang="ts">
import { ref, watch } from 'vue'
import type { StoryCategory } from './types'

interface Properties {
  categories: StoryCategory[]
  /** The chosen category as the address names it, or nothing for all of them. */
  chosen: string
}

const props = defineProps<Properties>()

const list = ref<HTMLElement | null>(null)

// On a phone the row scrolls sideways, and the chosen category may be past its edge.
watch(
  [() => props.chosen, list],
  () => {
    const link = list.value?.querySelector<HTMLElement>('[aria-current]')
    if (list.value && link)
      list.value.scrollLeft = link.offsetLeft - (list.value.clientWidth - link.offsetWidth) / 2
  },
  { flush: 'post' }
)
</script>

<template>
  <nav ref="list" class="categories" aria-label="Categories">
    <RouterLink
      v-for="{ name, slug } in [{ name: 'All', slug: '' }, ...categories]"
      :key="slug"
      :class="['categories__link', { 'categories__link--chosen': slug === chosen }]"
      :to="{ name: 'stories', query: slug ? { category: slug } : {} }"
      :aria-current="slug === chosen ? 'page' : undefined"
      >{{ name }}</RouterLink
    >
  </nav>
</template>

<style scoped>
.categories {
  position: relative;
  display: flex;
  overflow-x: auto;
  margin: 0 calc(var(--spacing-page) * -1);
  padding: var(--spacing-1) var(--spacing-page);
  scrollbar-width: none;
}

.categories__link {
  flex: none;
  padding: var(--spacing-3) var(--spacing-2);
  color: inherit;
}

.categories__link--chosen {
  color: var(--color-done-foreground);
  background: var(--color-done);
  font-weight: 600;
}

/* Kept inside the row, which cuts off what reaches past it. */
.categories__link:focus-visible {
  outline-offset: -4px;
}

@media (width >= 900px) {
  .categories {
    flex-wrap: wrap;
    margin: 0;
    padding: 0;
  }
}
</style>
