<script setup lang="ts">
import { CI_CHECKS, CI_REQUEST } from './config'
import FlowNode from './FlowNode.vue'
import FlowTrail from './FlowTrail.vue'
import type { StepPlayback, TrailStretch } from './types'

defineProps<{ playback: StepPlayback }>()

const DESCRIPTION =
  'A pull request passes the quality assurance: static analysis, unit tests, end to end tests, visual regression, dependencies, Lighthouse, a container image build and a preview deployment. Then it is merged, the image is built, the site is deployed and its errors are monitored.'

// Where each check's line picks up again after its name, in the wide drawing.
const WIDE_RESUME_X = [456, 416, 470, 474, 452, 420, 470, 398]
const CHECKS = CI_CHECKS.map(({ name }, index) => ({
  name,
  wideY: 20 + index * 40,
  resumeX: WIDE_RESUME_X[index],
  narrowY: 70 + index * 26
}))
// The last stop is drawn on its own, because its name ends where the drawing does.
const STAGES = [
  { name: 'Merge', wideX: 640, narrowY: 288 },
  { name: 'Image', wideX: 790, narrowY: 322 },
  { name: 'Deploy', wideX: 930, narrowY: 356 }
]
const END = { name: 'Monitoring', wideX: 1191, narrowY: 390 }
const STOPS = [...STAGES, END]

const NARROW_REQUEST_Y = 14
// The checks follow the pull request, and the merge follows them.
const FIRST_CHECK = 1
const FIRST_STAGE = FIRST_CHECK + CHECKS.length

// The merge waits for every check, so the lines behind them all run into it together.
const WIDE_STRETCHES: TrailStretch[] = [
  ...CHECKS.map(({ wideY }, index) => [
    `M290,${wideY} C240,${wideY} 240,160 190,160${index === 0 ? ' H9' : ''}`
  ]),
  CHECKS.map(
    ({ wideY, resumeX }) =>
      `M${STAGES[0].wideX},160 H580 C530,160 530,${wideY} 480,${wideY} H${resumeX}`
  ),
  ...STOPS.slice(1).map(({ wideX }, index) => [`M${wideX},160 H${STOPS[index].wideX}`])
]
const NARROW_STRETCHES: TrailStretch[] = [
  ...CHECKS.map(({ narrowY }, index) => [
    `M40,${narrowY} H7 V${CHECKS[index - 1]?.narrowY ?? NARROW_REQUEST_Y}`
  ]),
  ...STOPS.map(({ narrowY }, index) => [
    `M7,${narrowY} V${STOPS[index - 1]?.narrowY ?? CHECKS[CHECKS.length - 1].narrowY}`
  ])
]
</script>

<template>
  <svg
    class="flow flow--wide"
    viewBox="-1 -44 1202 364"
    preserveAspectRatio="xMinYMid"
    role="group"
    :aria-label="DESCRIPTION"
  >
    <FlowTrail :stretches="WIDE_STRETCHES" :playback="playback" />
    <FlowNode :x="9" :y="160" :step="0" :label="CI_REQUEST.name" :playback="playback" />
    <text class="flow__stage" x="0" y="204">{{ CI_REQUEST.name }}</text>
    <text class="flow__stage flow__stage--small" x="290" y="-24">Quality assurance</text>
    <g v-for="({ name, wideY }, index) in CHECKS" :key="name">
      <FlowNode
        :x="299"
        :y="wideY"
        :step="FIRST_CHECK + index"
        :label="name"
        :playback="playback"
      />
      <text class="flow__detail" x="318" :y="wideY">{{ name }}</text>
    </g>
    <g v-for="({ name, wideX }, index) in STAGES" :key="name">
      <FlowNode
        :x="wideX"
        :y="160"
        :step="FIRST_STAGE + index"
        :label="name"
        :playback="playback"
      />
      <text class="flow__stage" :x="wideX - 9" y="204">{{ name }}</text>
    </g>
    <FlowNode
      :x="END.wideX"
      :y="160"
      :step="FIRST_STAGE + STAGES.length"
      :label="END.name"
      :playback="playback"
      is-end
    />
    <text class="flow__stage flow__stage--end" x="1200" y="204">{{ END.name }}</text>
  </svg>

  <svg
    class="flow flow--narrow"
    viewBox="-3 0 338 404"
    preserveAspectRatio="xMinYMid"
    role="group"
    :aria-label="DESCRIPTION"
  >
    <FlowTrail :stretches="NARROW_STRETCHES" :playback="playback" />
    <FlowNode
      :x="7"
      :y="NARROW_REQUEST_Y"
      :step="0"
      :label="CI_REQUEST.name"
      :playback="playback"
    />
    <text class="flow__stage" x="32" :y="NARROW_REQUEST_Y">{{ CI_REQUEST.name }}</text>
    <text class="flow__stage flow__stage--small" x="40" y="42">Quality assurance</text>
    <g v-for="({ name, narrowY }, index) in CHECKS" :key="name">
      <FlowNode
        :x="49"
        :y="narrowY"
        :step="FIRST_CHECK + index"
        :label="name"
        :playback="playback"
      />
      <text class="flow__detail" x="70" :y="narrowY">{{ name }}</text>
    </g>
    <g v-for="({ name, narrowY }, index) in STOPS" :key="name">
      <FlowNode
        :x="7"
        :y="narrowY"
        :step="FIRST_STAGE + index"
        :label="name"
        :playback="playback"
        :is-end="index === STAGES.length"
      />
      <text class="flow__stage" x="32" :y="narrowY">{{ name }}</text>
    </g>
  </svg>
</template>

<style scoped src="./flow.css"></style>
