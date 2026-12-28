<script setup lang="ts">
import { HERO_PHOTO } from '@/config/site'

interface Properties {
  /** A band is too low for the whole photo, so it shows the pond at the bottom. */
  isBand?: boolean
}

defineProps<Properties>()
</script>

<template>
  <picture class="garden-photo">
    <source media="(orientation: portrait) and (width < 760px)" :srcset="HERO_PHOTO.portrait" />
    <img
      :class="['garden-photo__image', { 'garden-photo__image--band': isBand }]"
      :src="HERO_PHOTO.fallback"
      :srcset="HERO_PHOTO.wide"
      sizes="100vw"
      :width="HERO_PHOTO.width"
      :height="HERO_PHOTO.height"
      :alt="HERO_PHOTO.alt"
      fetchpriority="high"
    />
  </picture>
</template>

<style scoped>
.garden-photo {
  position: absolute;
  inset: 0;
  z-index: -2;
}

.garden-photo__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--position-hero-photo);
}

.garden-photo__image--band {
  object-position: var(--position-band-photo);
}
</style>
