<script setup lang="ts">
import SiteFooter from '@/components/SiteFooter.vue'
import type { LegalText } from './types'

interface Properties {
  text: LegalText
}

defineProps<Properties>()
</script>

<template>
  <main class="legal">
    <RouterLink class="legal__back" to="/">← Giuseppe Leo</RouterLink>
    <h1 class="legal__title">{{ text.title }}</h1>
    <section v-for="{ heading, paragraphs, missing } in text.sections" :key="heading">
      <h2 class="legal__heading">{{ heading }}</h2>
      <p v-for="paragraph in paragraphs" :key="paragraph" class="legal__text">{{ paragraph }}</p>
      <p v-for="item in missing" :key="item" class="legal__text">
        <mark>[To fill in: {{ item }}]</mark>
      </p>
    </section>
  </main>
  <SiteFooter />
</template>

<style scoped>
.legal {
  box-sizing: border-box;
  max-width: var(--width-page);
  margin: 0 auto;
  padding: var(--spacing-12) var(--spacing-page) 0;
}

.legal__back {
  color: inherit;
}

.legal__title {
  margin: var(--spacing-24) 0 var(--spacing-12);
  font-family: var(--font-display);
  font-size: var(--font-size-title);
  font-weight: 400;
  line-height: var(--line-height-display);
}

.legal__heading {
  margin: var(--spacing-12) 0 var(--spacing-3);
  font-family: var(--font-display);
  font-size: var(--font-size-step);
  font-weight: 400;
  line-height: var(--line-height-display);
}

.legal__text {
  max-width: var(--width-prose);
  margin: 0 0 var(--spacing-3);
}
</style>
