<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { assetsRelease } from '@webgamekit/threejs'
import { Button } from '@/components/ui/button'
import SkillDrawer from './SkillDrawer.vue'
import LcdScreen from './LcdScreen.vue'
import { SKILL_AREAS, SKILLS_CITY_MODEL, OWNER_SUMMARY } from './config'
import {
  createCityStage,
  fitCityCamera,
  getScreenRect,
  pickDistrict,
  updateDistrictLift,
  updateCityMotion
} from './cityStage'
import type { SkillsCityStage, CanvasRect } from './types'

const MILLISECONDS_PER_SECOND = 1000

const canvas = ref<HTMLCanvasElement | null>(null)
const hovered = ref<string | null>(null)
const hoveredArea = computed(() => SKILL_AREAS.find(({ district }) => district === hovered.value))
const opened = ref<string | null>(null)
const openedArea = computed(
  () => SKILL_AREAS.find(({ district }) => district === opened.value) ?? null
)
const screenRect = ref<CanvasRect | null>(null)

let stage: SkillsCityStage | null = null
let frameId = 0
let isOnScreen = false
let resizeObserver: ResizeObserver | null = null
let visibilityObserver: IntersectionObserver | null = null
const startedAt = performance.now()

// The city animates only while it is on screen; off screen it renders just enough to finish a
// lift and to stay correct after a resize.
const renderFrame = (): void => {
  if (!stage) return
  updateCityMotion(stage, (performance.now() - startedAt) / MILLISECONDS_PER_SECOND)
  // The district whose drawer is open stays lifted while the pointer is away on the drawer.
  const isLifting = updateDistrictLift(stage, hovered.value ?? opened.value)
  stage.renderer.render(stage.scene, stage.camera)
  frameId = isOnScreen || isLifting ? requestAnimationFrame(renderFrame) : 0
}

const requestRender = (): void => {
  if (!frameId) frameId = requestAnimationFrame(renderFrame)
}

const resizeStage = (): void => {
  if (!stage || !canvas.value) return
  const { clientWidth, clientHeight } = canvas.value
  stage.renderer.setSize(clientWidth, clientHeight, false)
  fitCityCamera(stage.camera, stage.outline, clientWidth / clientHeight)
  screenRect.value = stage.screen ? getScreenRect(stage.camera, stage.screen) : null
  requestRender()
}

const setHovered = (district: string | null): void => {
  if (district === hovered.value) return
  hovered.value = district
  requestRender()
}

const onPointerMove = (event: PointerEvent): void => {
  if (stage) setHovered(pickDistrict(stage, event.clientX, event.clientY))
}

const onClick = (event: MouseEvent): void => {
  if (stage) opened.value = pickDistrict(stage, event.clientX, event.clientY)
}

watch(opened, requestRender)

onMounted(async () => {
  if (!canvas.value) return
  stage = await createCityStage(canvas.value)
  // The component can unmount while the model loads, taking the canvas with it.
  if (!canvas.value) return
  resizeObserver = new ResizeObserver(resizeStage)
  resizeObserver.observe(canvas.value)
  visibilityObserver = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting
    if (isOnScreen) requestRender()
  })
  visibilityObserver.observe(canvas.value)
  resizeStage()
})

onUnmounted(() => {
  cancelAnimationFrame(frameId)
  resizeObserver?.disconnect()
  visibilityObserver?.disconnect()
  stage?.renderer.dispose()
  stage = null
  assetsRelease(`${import.meta.env.BASE_URL}${SKILLS_CITY_MODEL}`)
})
</script>

<template>
  <div class="skills-city">
    <canvas
      ref="canvas"
      class="skills-city__canvas"
      :class="{ 'skills-city__canvas--pointing': hovered }"
      role="img"
      aria-label="A small city with one district for each area of work"
      @pointermove="onPointerMove"
      @pointerdown="onPointerMove"
      @pointerleave="setHovered(null)"
      @click="onClick"
    />
    <!-- The signs in the city already name the district, so only a phone's screen shows it. -->
    <LcdScreen
      v-if="screenRect"
      :rect="screenRect"
      :title="hoveredArea?.title ?? 'What I work on'"
      :line="hoveredArea?.line ?? OWNER_SUMMARY"
      :describing="Boolean(hoveredArea)"
    />
    <!-- The districts as buttons for keyboards and screen readers: hidden until one has focus,
         then shown as a row under the city. -->
    <ul class="skills-city__explore" aria-label="Areas of work">
      <li v-for="area in SKILL_AREAS" :key="area.district">
        <Button variant="link" size="sm" @click="opened = area.district">{{ area.title }}</Button>
      </li>
    </ul>
    <SkillDrawer :area="openedArea" @close="opened = null" />
  </div>
</template>

<style scoped>
.skills-city {
  position: relative;
}

/* App.vue positions every canvas absolutely for full-screen scenes; this one sits in the flow. */
.skills-city__canvas {
  position: relative;
  display: block;
  width: 100%;
  height: clamp(14rem, 60vw, 38rem);
  touch-action: pan-y;
}

.skills-city__explore {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  list-style: none;
  white-space: nowrap;
}

.skills-city__explore:focus-within {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  width: auto;
  height: auto;
  margin: var(--spacing-2) 0 0;
  overflow: visible;
  clip-path: none;
  gap: var(--spacing-2);
}

.skills-city__canvas--pointing {
  cursor: pointer;
}
</style>
