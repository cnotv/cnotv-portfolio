<script setup lang="ts">
import { CI_CHECKS, CI_REQUEST } from './config'
import FlowNode from './FlowNode.vue'
import FlowTrail from './FlowTrail.vue'
import FlowWindow from './FlowWindow.vue'
import type { FlowBox, FlowPoint, StepPlayback, TrailStretch } from './types'

defineProps<{ playback: StepPlayback }>()

const BOX: FlowBox = { x: -1, y: -44, width: 1202, height: 364 }
const DESCRIPTION =
  'A pull request passes the quality assurance: static analysis, unit tests, end to end tests, visual regression, a dependency audit, a container image build, a Dokku preview and a Lighthouse score of that preview. Then it is merged, the image is built, the site is deployed and its errors are monitored.'

// Where each check's line picks up again after its name.
const RESUME_X = [456, 416, 470, 474, 480, 470, 398, 420]
const LINE_Y = 160
const REQUEST: FlowPoint = { x: 9, y: LINE_Y }
const CHECKS = CI_CHECKS.map(({ name }, index) => ({
  name,
  x: 299,
  y: 20 + index * 40,
  resumeX: RESUME_X[index]
}))
// The last stop is drawn on its own, because its name ends where the drawing does.
const STAGES = [
  { name: 'Merge', x: 640, y: LINE_Y },
  { name: 'Image', x: 790, y: LINE_Y },
  { name: 'Deploy', x: 930, y: LINE_Y }
]
const END = { name: 'Monitoring', x: 1191, y: LINE_Y }
const STOPS: FlowPoint[] = [REQUEST, ...CHECKS, ...STAGES, END]

// The checks follow the pull request, and the merge follows them.
const FIRST_CHECK = 1
const FIRST_STAGE = FIRST_CHECK + CHECKS.length

// The merge waits for every check, so the lines behind them all run into it together.
const STRETCHES: TrailStretch[] = [
  ...CHECKS.map(({ y }, index) => [
    `M290,${y} C240,${y} 240,160 190,160${index === 0 ? ' H9' : ''}`
  ]),
  CHECKS.map(({ y, resumeX }) => `M${STAGES[0].x},160 H580 C530,160 530,${y} 480,${y} H${resumeX}`),
  ...[...STAGES.slice(1), END].map(({ x }, index) => [`M${x},160 H${STAGES[index].x}`])
]
</script>

<template>
  <FlowWindow :description="DESCRIPTION" :box="BOX" :stops="STOPS" :playback="playback">
    <FlowTrail :stretches="STRETCHES" :playback="playback" />
    <FlowNode
      :x="REQUEST.x"
      :y="REQUEST.y"
      :step="0"
      :label="CI_REQUEST.name"
      :playback="playback"
    />
    <text class="flow__stage" x="0" y="204">{{ CI_REQUEST.name }}</text>
    <text class="flow__stage flow__stage--small" x="290" y="-24">Quality assurance</text>
    <g v-for="({ name, x, y }, index) in CHECKS" :key="name">
      <FlowNode :x="x" :y="y" :step="FIRST_CHECK + index" :label="name" :playback="playback" />
      <text class="flow__detail" x="318" :y="y">{{ name }}</text>
    </g>
    <g v-for="({ name, x, y }, index) in STAGES" :key="name">
      <FlowNode :x="x" :y="y" :step="FIRST_STAGE + index" :label="name" :playback="playback" />
      <text class="flow__stage" :x="x - 9" y="204">{{ name }}</text>
    </g>
    <FlowNode
      :x="END.x"
      :y="END.y"
      :step="FIRST_STAGE + STAGES.length"
      :label="END.name"
      :playback="playback"
      is-end
    />
    <text class="flow__stage flow__stage--end" x="1200" y="204">{{ END.name }}</text>
  </FlowWindow>
</template>

<style scoped src="./flow.css"></style>
