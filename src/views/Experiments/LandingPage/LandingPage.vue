<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import AiFlow from './AiFlow.vue'
import CiFlow from './CiFlow.vue'
import StepList from './StepList.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import {
  AI_LEAD,
  AI_STEPS,
  AI_TITLE,
  CI_LEAD,
  CI_STEPS,
  CI_TITLE,
  HERO_PHOTO,
  OWNER_NAME,
  OWNER_PLACE,
  OWNER_ROLE,
  QUALITY_CHECKS,
  QUALITY_TITLE,
  SIDE_PROJECTS,
  SIDE_TITLE
} from './config'

const pageLoaded = (): Promise<unknown> =>
  document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }))

// Three.js is most of the page's weight and only draws decoration, so the text and the photo go first.
const ChromeLogo = defineAsyncComponent(async () => {
  await pageLoaded()
  return import('./ChromeLogo.vue')
})
const FlowBackdrop = defineAsyncComponent(async () => {
  await pageLoaded()
  return import('./FlowBackdrop.vue')
})
</script>

<template>
  <FlowBackdrop />
  <header class="hero">
    <picture>
      <source media="(orientation: portrait) and (width < 760px)" :srcset="HERO_PHOTO.portrait" />
      <img
        class="hero__photo"
        :src="HERO_PHOTO.fallback"
        :srcset="HERO_PHOTO.wide"
        sizes="100vw"
        :width="HERO_PHOTO.width"
        :height="HERO_PHOTO.height"
        :alt="HERO_PHOTO.alt"
        fetchpriority="high"
      />
    </picture>
    <div class="hero__logo">
      <ChromeLogo />
    </div>
    <h1 class="hero__name">
      <span v-for="(part, index) in OWNER_NAME" :key="part">{{ index ? ' ' : '' }}{{ part }}</span>
    </h1>
    <p class="hero__role">
      {{ OWNER_ROLE }}<span class="hero__place">{{ OWNER_PLACE }}</span>
    </p>
    <a class="hero__link" href="#how-i-work">How I work ↓</a>
  </header>

  <main class="work">
    <section id="how-i-work" class="work__section" aria-labelledby="ci-title">
      <h2 id="ci-title" class="work__title">{{ CI_TITLE }}</h2>
      <CiFlow />
      <div class="work__split">
        <p class="work__lead">{{ CI_LEAD }}</p>
        <StepList :steps="CI_STEPS" :columns="2" />
      </div>
    </section>

    <section class="work__section" aria-labelledby="ai-title">
      <h2 id="ai-title" class="work__title">
        <span v-for="line in AI_TITLE" :key="line" class="work__title-line">{{ line }} </span>
      </h2>
      <p class="work__lead work__lead--wide">{{ AI_LEAD }}</p>
      <AiFlow />
      <StepList :steps="AI_STEPS" :columns="4" />
    </section>

    <section class="work__section" aria-labelledby="quality-title">
      <h2 id="quality-title" class="work__title">{{ QUALITY_TITLE }}</h2>
      <dl class="checks">
        <div v-for="{ name, text } in QUALITY_CHECKS" :key="name" class="checks__row">
          <dt class="checks__name">{{ name }}</dt>
          <dd class="checks__text">{{ text }}</dd>
        </div>
      </dl>
    </section>

    <section class="work__section" aria-labelledby="side-title">
      <h2 id="side-title" class="work__title">{{ SIDE_TITLE }}</h2>
      <ul class="projects">
        <li v-for="{ name, text, linkLabel, url } in SIDE_PROJECTS" :key="name">
          <h3 class="projects__name">{{ name }}</h3>
          <p class="projects__text">{{ text }}</p>
          <a class="projects__link" :href="url">{{ linkLabel }} ↗</a>
        </li>
      </ul>
    </section>
  </main>

  <SiteFooter />
</template>

<style scoped>
.hero {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template:
    'logo logo' minmax(0, 1fr)
    'name name' auto
    'role link' auto / 1fr auto;
  align-items: end;
  box-sizing: border-box;
  min-height: 100svh;
  padding: var(--spacing-hero-block) var(--spacing-page);
  color: var(--color-hero-foreground);
}

.hero::after {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--gradient-hero-shade);
  content: '';
}

.hero__photo {
  position: absolute;
  inset: 0;
  z-index: -2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--position-hero-photo);
}

.hero__logo {
  position: relative;
  grid-area: logo;
  place-self: start center;
  width: var(--width-hero-logo);
  max-width: 100%;
  height: var(--height-hero-logo);
}

.hero__name {
  grid-area: name;
  margin: 0 0 var(--spacing-hero-name);
  font-family: var(--font-display);
  font-size: var(--font-size-name);
  font-weight: 400;
  line-height: 1;
  white-space: nowrap;
}

.hero__role {
  grid-area: role;
  margin: 0;
  font-size: var(--font-size-lead);
}

.hero__place {
  display: block;
  font-family: var(--font-display);
  font-size: var(--font-size-place);
  line-height: var(--line-height-display);
}

.hero__link {
  grid-area: link;
  color: inherit;
  font-size: var(--font-size-lead);
}

.work {
  box-sizing: border-box;
  max-width: var(--width-page);
  margin: 0 auto;
  padding: 0 var(--spacing-page);
}

.work__section {
  display: grid;
  gap: var(--spacing-block);
  padding-top: var(--spacing-section);
}

.work__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--font-size-title);
  font-weight: 400;
  line-height: var(--line-height-display);
  text-indent: -0.03em;
  text-wrap: balance;
}

.work__title-line {
  display: block;
}

.work__lead {
  max-width: var(--width-lead);
  margin: 0;
  font-size: var(--font-size-lead);
}

.work__lead--wide {
  max-width: var(--width-lead-wide);
  margin-top: calc(var(--spacing-12) - var(--spacing-block));
}

.work__split {
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.checks {
  margin: 0;
}

.checks__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: baseline;
  padding: var(--spacing-6) 0;
  border-top: var(--border-line);
}

.checks__name {
  font-family: var(--font-display);
  font-size: var(--font-size-step);
  line-height: var(--line-height-display);
}

.checks__text {
  margin: 0;
  color: var(--color-muted-foreground);
}

.projects {
  display: grid;
  grid-template-columns: 1fr 1fr;
  margin: 0;
  padding: 0;
  list-style: none;
}

.projects__name {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--font-size-project);
  font-weight: 400;
  line-height: var(--line-height-display);
}

.projects__text {
  max-width: var(--width-project);
  margin: var(--spacing-5) 0 var(--spacing-6);
  color: var(--color-muted-foreground);
}

.projects__link {
  color: inherit;
  font-weight: 600;
}

@media (width < 900px) {
  .work__split,
  .projects {
    grid-template-columns: 1fr;
    gap: var(--spacing-block);
  }
}

@media (width < 600px) {
  .hero {
    grid-template:
      'logo' minmax(0, 1fr)
      'name' auto
      'role' auto
      'link' auto / 1fr;
    row-gap: var(--spacing-6);
  }

  .hero__name {
    font-size: var(--font-size-name-stacked);
  }

  .hero__name span {
    display: block;
  }

  .checks__row {
    grid-template-columns: 1fr;
    gap: var(--spacing-1);
  }
}
</style>
