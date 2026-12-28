<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import GardenPhoto from '@/components/GardenPhoto.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import CategoryPicker from './CategoryPicker.vue'
import StoryEntry from './StoryEntry.vue'
import { STORIES } from './config'
import { findStories, listCategories } from './storyCategories'

/** How many stories show before someone asks for the rest. */
const FIRST_STORY_COUNT = 8

const route = useRoute()
const categories = listCategories(STORIES)

// The built HTML holds every story, whatever the address asks for, and the browser's first render
// has to match it.
const isMounted = ref(false)
onMounted(() => {
  isMounted.value = true
})
const chosenCategory = computed(
  () =>
    (isMounted.value && categories.find(({ slug }) => slug === route.query.category)?.slug) || ''
)

const found = computed(() => findStories(STORIES, chosenCategory.value))
const isUnfolded = ref(false)
const shownCount = computed(() => (isUnfolded.value ? found.value.length : FIRST_STORY_COUNT))
const foldedCount = computed(() => Math.max(0, found.value.length - shownCount.value))
</script>

<template>
  <header class="band">
    <GardenPhoto is-band />
    <RouterLink class="band__home" :to="{ name: 'landing' }">← Giuseppe Leo</RouterLink>
    <h1 class="band__title">Career stories</h1>
  </header>

  <main class="stories">
    <CategoryPicker :categories="categories" :chosen="chosenCategory" />
    <div class="stories__list">
      <!-- Folded stories are only hidden, so the built HTML has them for search engines. -->
      <StoryEntry
        v-for="(story, index) in found"
        v-show="index < shownCount"
        :key="story.id"
        :story="story"
      />
    </div>
    <button v-if="foldedCount" class="stories__more" type="button" @click="isUnfolded = true">
      Show {{ foldedCount }} more stories
    </button>
  </main>

  <SiteFooter />
</template>

<style scoped>
.band {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: start;
  box-sizing: border-box;
  height: var(--height-band);
  padding: var(--spacing-hero-block) var(--spacing-page);
  color: var(--color-hero-foreground);
}

.band::after {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--gradient-band-shade);
  content: '';
}

.band__home {
  color: inherit;
  font-family: var(--font-display);
  font-size: var(--font-size-story);
}

.band__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--font-size-title);
  font-weight: 400;
  line-height: var(--line-height-display);
  text-indent: -0.03em;
}

.stories {
  box-sizing: border-box;
  max-width: var(--width-page);
  margin: 0 auto;
  padding: var(--spacing-block-small) var(--spacing-page) 0;
}

.stories__list {
  margin-top: var(--spacing-block-small);
  border-bottom: var(--border-line);
}

.stories__more {
  margin-top: var(--spacing-10);
  padding: var(--spacing-4) var(--spacing-5);
  border: 0;
  color: var(--color-done-foreground);
  background: var(--color-done);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.stories__more:focus-visible {
  outline: var(--outline-focus);
  outline-offset: 0.25em;
}
</style>
