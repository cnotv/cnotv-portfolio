<script setup lang="ts">
import { computed } from 'vue'
import { getEvidenceLabel } from './evidenceLabel'
import type { CareerStory } from './types'

interface Properties {
  story: CareerStory
}

const props = defineProps<Properties>()

const parts = computed(() =>
  [
    { name: 'Situation', text: props.story.situation },
    { name: 'Task', text: props.story.task },
    { name: 'Action', text: props.story.action },
    { name: 'Result', text: props.story.result }
  ].filter(({ text }) => text)
)
const links = computed(() => [
  ...props.story.epics,
  ...props.story.evidence.map((url) => ({ label: getEvidenceLabel(url), url }))
])
</script>

<template>
  <details class="story">
    <summary class="story__summary">
      <h2 class="story__title">{{ story.title }}</h2>
      <p class="story__facts">{{ story.organisation }} · {{ story.categories.join(', ') }}</p>
      <p class="story__lead">{{ story.summary }}</p>
    </summary>
    <div class="story__body">
      <dl class="story__parts">
        <template v-for="{ name, text } in parts" :key="name">
          <dt class="story__part">{{ name }}</dt>
          <dd class="story__text">{{ text }}</dd>
        </template>
      </dl>
      <ul v-if="links.length" class="story__links" aria-label="Evidence">
        <li v-for="{ label, url } in links" :key="url">
          <a class="story__link" :href="url" target="_blank" rel="noopener">{{ label }} ↗</a>
        </li>
      </ul>
    </div>
  </details>
</template>

<style scoped>
.story {
  border-top: var(--border-line);
}

.story__summary {
  display: grid;
  grid-template:
    'title mark' auto
    'facts facts' auto
    'lead lead' auto / minmax(0, 1fr) auto;
  gap: var(--spacing-1) var(--spacing-4);
  padding: var(--spacing-6) 0;
  cursor: pointer;
  list-style: none;
}

/* Safari keeps its own triangle otherwise. */
.story__summary::-webkit-details-marker {
  display: none;
}

.story__summary::after {
  grid-area: mark;
  content: '↓' / '';
}

.story[open] .story__summary::after {
  content: '↑' / '';
}

.story__summary:focus-visible {
  outline: var(--outline-focus);
}

.story__summary:hover .story__title {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}

.story__title {
  grid-area: title;
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--font-size-story);
  font-weight: 400;
  line-height: var(--line-height-display);
}

.story__facts {
  grid-area: facts;
  margin: 0;
  color: var(--color-muted-foreground);
}

.story__lead {
  grid-area: lead;
  max-width: var(--width-lead-wide);
  margin: var(--spacing-1) 0 0;
}

.story__body {
  display: grid;
  gap: var(--spacing-6);
  max-width: var(--width-lead-wide);
  padding-bottom: var(--spacing-10);
}

.story__parts {
  display: grid;
  margin: 0;
}

.story__part {
  font-weight: 600;
}

.story__text {
  margin: 0 0 var(--spacing-3);
}

.story__links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-1) var(--spacing-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.story__link {
  color: inherit;
  font-weight: 600;
}

@media (width >= 900px) {
  .story__summary {
    grid-template:
      'title lead mark' auto
      'facts lead mark' 1fr / var(--width-story-title) minmax(0, 1fr) auto;
    column-gap: var(--spacing-5);
  }

  .story__lead {
    margin: 0;
  }

  .story__body {
    max-width: none;
    margin-left: calc(var(--width-story-title) + var(--spacing-5));
  }

  .story__parts {
    grid-template-columns: auto minmax(0, var(--width-story-part));
    column-gap: var(--spacing-8);
    justify-content: start;
  }
}
</style>
