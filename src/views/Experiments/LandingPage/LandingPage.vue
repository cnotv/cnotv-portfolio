<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import AiFlow from './AiFlow.vue'
import CiFlow from './CiFlow.vue'
import StageObject from './StageObject.vue'
import StepList from './StepList.vue'
import StepPlayer from './StepPlayer.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import { pageLoaded } from '@/utils/pageLoaded'
import {
  AGENT_BASE,
  AI_LEAD,
  AI_STEPS,
  AI_TITLE,
  CI_LEAD,
  CI_LINK,
  CI_STEPS,
  CI_TITLE,
  HERO_PHOTO,
  OWNER_NAME,
  OWNER_PLACE,
  OWNER_ROLE,
  QUALITY_CHECKS,
  QUALITY_TITLE,
  REACH_LEAD,
  REACH_STEPS,
  REACH_TITLE,
  SIDE_PROJECTS,
  SIDE_TITLE
} from './config'

// Someone who asked for less motion starts the recordings themselves.
const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Three.js is most of the page's weight and only draws decoration, so the text and the photo go first.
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
    <StageObject class="hero__logo" shape="logo" />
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
      <p class="work__lead work__lead--wide">
        {{ CI_LEAD }}
        <a class="inline-link" :href="CI_LINK.url">{{ CI_LINK.label }} ↗</a>
      </p>
      <StepPlayer :steps="CI_STEPS" :columns="2">
        <template #diagram="{ playback }"><CiFlow :playback="playback" /></template>
        <template #aside><StageObject class="work__object" shape="containers" /></template>
      </StepPlayer>
    </section>

    <section class="work__section" aria-labelledby="ai-title">
      <h2 id="ai-title" class="work__title">{{ AI_TITLE }}</h2>
      <div class="work__beside work__beside--lead">
        <p class="work__lead work__lead--wide">
          {{ AI_LEAD.before }}<a class="inline-link" :href="AGENT_BASE.url">{{ AGENT_BASE.name }}</a
          >{{ AI_LEAD.after }}
        </p>
        <StageObject class="work__object" shape="pullRequest" />
      </div>
      <StepPlayer :steps="AI_STEPS" :columns="4">
        <template #diagram="{ playback }"><AiFlow :playback="playback" /></template>
      </StepPlayer>
    </section>

    <section class="work__section" aria-labelledby="quality-title">
      <h2 id="quality-title" class="work__title">{{ QUALITY_TITLE }}</h2>
      <div class="work__beside">
        <dl class="checks">
          <div v-for="{ name, text } in QUALITY_CHECKS" :key="name" class="checks__row">
            <dt class="checks__name">{{ name }}</dt>
            <dd class="checks__text">{{ text }}</dd>
          </div>
        </dl>
        <StageObject class="work__object" shape="beetle" />
      </div>
    </section>

    <section class="work__section" aria-labelledby="reach-title">
      <h2 id="reach-title" class="work__title">
        <span v-for="line in REACH_TITLE" :key="line" class="work__title-line">{{ line }} </span>
      </h2>
      <div class="work__beside work__beside--lead">
        <p class="work__lead work__lead--wide">{{ REACH_LEAD }}</p>
        <StageObject class="work__object" shape="lighthouse" />
      </div>
      <StepList :steps="REACH_STEPS" :columns="3" />
    </section>

    <section class="work__section" aria-labelledby="side-title">
      <h2 id="side-title" class="work__title">{{ SIDE_TITLE }}</h2>
      <ul class="projects">
        <li v-for="{ name, text, preview, links } in SIDE_PROJECTS" :key="name">
          <video
            class="projects__preview"
            :src="preview.video"
            :poster="preview.poster"
            :aria-label="preview.label"
            :autoplay="!isStill"
            muted
            loop
            playsinline
            :controls="isStill"
            preload="none"
          />
          <h3 class="projects__name">{{ name }}</h3>
          <p class="projects__text">{{ text }}</p>
          <div class="projects__links">
            <a
              v-for="{ label, url, opensNewTab } in links"
              :key="url"
              class="projects__link"
              :href="url"
              :target="opensNewTab ? '_blank' : undefined"
              :rel="opensNewTab ? 'noopener' : undefined"
            >
              {{ label }} ↗
            </a>
          </div>
        </li>
      </ul>
    </section>
  </main>

  <SiteFooter />
</template>

<style scoped src="./inlineLink.css"></style>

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
}

.work__object {
  width: 100%;
  max-width: var(--width-object);
  height: var(--height-object);
}

.work__beside {
  display: grid;
  grid-template-columns: 1fr var(--width-object);
  gap: var(--spacing-block);
  align-items: center;
}

.work__beside--lead {
  align-items: start;
  margin-top: calc(var(--spacing-12) - var(--spacing-block));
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

.projects__preview {
  display: block;
  width: 100%;
  max-width: var(--width-project);
  aspect-ratio: 8 / 5;
  margin-bottom: var(--spacing-6);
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

.projects__links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-6);
}

.projects__link {
  color: inherit;
  font-weight: 600;
}

@media (width >= 900px) {
  .hero {
    grid-template:
      '. .' minmax(0, 1fr)
      'name logo' auto
      'role link' auto / auto 1fr;
  }

  .hero__name {
    font-size: var(--font-size-name-beside);
  }

  .hero__logo {
    place-self: start;
    width: var(--width-hero-logo-beside);
    height: var(--height-hero-logo-beside);
    margin: var(--spacing-hero-logo-beside);
  }

  .hero__link {
    justify-self: end;
  }
}

@media (width < 900px) {
  .work__beside,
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
