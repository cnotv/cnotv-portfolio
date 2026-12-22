<script setup lang="ts">
import { FOOTER_LINKS } from '@/config/site'
</script>

<template>
  <footer class="site-footer">
    <nav class="site-footer__links" aria-label="Profiles and sites">
      <a v-for="{ label, url } in FOOTER_LINKS" :key="label" :href="url">{{ label }}</a>
    </nav>
    <nav class="site-footer__links" aria-label="Legal">
      <RouterLink to="/legal-notice">Legal notice</RouterLink>
      <RouterLink to="/privacy">Privacy</RouterLink>
    </nav>
  </footer>
</template>

<style scoped>
.site-footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--spacing-6) var(--spacing-10);
  box-sizing: border-box;
  max-width: var(--width-page);
  margin: 0 auto;
  padding: var(--spacing-section) var(--spacing-page) var(--spacing-24);
}

.site-footer__links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-4) var(--spacing-10);
}

.site-footer a {
  color: inherit;
}
</style>
