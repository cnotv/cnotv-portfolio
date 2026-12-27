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
// On a phone the checks stand in two columns between two rails, and the stages in a row below them.
const NARROW_ROWS = CI_CHECKS.length / 2
const NARROW_START_X = 9
const NARROW_SECOND_TRUNK_X = 188
const NARROW_RAIL = { top: 28, bottom: 144 }
const NARROW_REQUEST_Y = 12
const NARROW_STAGE_Y = 166
const CHECKS = CI_CHECKS.map(({ name }, index) => ({
  name,
  wideY: 20 + index * 40,
  resumeX: WIDE_RESUME_X[index],
  narrowTrunkX: index < NARROW_ROWS ? NARROW_START_X : NARROW_SECOND_TRUNK_X,
  narrowY: 46 + (index % NARROW_ROWS) * 26
}))
// The last stop is drawn on its own, because its name ends where the drawing does.
const STAGES = [
  { name: 'Merge', wideX: 640, narrowX: NARROW_START_X },
  { name: 'Image', wideX: 790, narrowX: 87 },
  { name: 'Deploy', wideX: 930, narrowX: 160 }
]
const END = { name: 'Monitoring', wideX: 1191, narrowX: 326 }
const STOPS = [...STAGES, END]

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
  ...CHECKS.map(({ narrowTrunkX, narrowY }, index) => {
    const isFirstOfColumn = index % NARROW_ROWS === 0
    const intoColumn =
      index === 0 ? `V${NARROW_REQUEST_Y}` : `V${NARROW_RAIL.top} H${NARROW_START_X}`
    return [
      `M${narrowTrunkX + 9},${narrowY} H${narrowTrunkX} ${isFirstOfColumn ? intoColumn : `V${narrowY - 26}`}`
    ]
  }),
  [NARROW_START_X, NARROW_SECOND_TRUNK_X].map(
    (trunkX) =>
      `M${NARROW_START_X},${NARROW_STAGE_Y} V${NARROW_RAIL.bottom} H${trunkX} V${CHECKS[NARROW_ROWS - 1].narrowY}`
  ),
  ...STOPS.slice(1).map(({ narrowX }, index) => [
    `M${narrowX},${NARROW_STAGE_Y} H${STOPS[index].narrowX}`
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
    viewBox="-1 0 338 204"
    preserveAspectRatio="xMinYMid"
    role="group"
    :aria-label="DESCRIPTION"
  >
    <FlowTrail :stretches="NARROW_STRETCHES" :playback="playback" />
    <FlowNode
      :x="NARROW_START_X"
      :y="NARROW_REQUEST_Y"
      :step="0"
      :label="CI_REQUEST.name"
      :playback="playback"
    />
    <text class="flow__stage" x="28" :y="NARROW_REQUEST_Y">{{ CI_REQUEST.name }}</text>
    <text class="flow__stage flow__stage--small" :x="NARROW_SECOND_TRUNK_X" :y="NARROW_REQUEST_Y">
      Quality assurance
    </text>
    <g v-for="({ name, narrowTrunkX, narrowY }, index) in CHECKS" :key="name">
      <FlowNode
        :x="narrowTrunkX + 18"
        :y="narrowY"
        :step="FIRST_CHECK + index"
        :label="name"
        :playback="playback"
      />
      <text class="flow__detail" :x="narrowTrunkX + 33" :y="narrowY">{{ name }}</text>
    </g>
    <g v-for="({ name, narrowX }, index) in STAGES" :key="name">
      <FlowNode
        :x="narrowX"
        :y="NARROW_STAGE_Y"
        :step="FIRST_STAGE + index"
        :label="name"
        :playback="playback"
      />
      <text class="flow__stage" :x="narrowX - 9" y="192">{{ name }}</text>
    </g>
    <FlowNode
      :x="END.narrowX"
      :y="NARROW_STAGE_Y"
      :step="FIRST_STAGE + STAGES.length"
      :label="END.name"
      :playback="playback"
      is-end
    />
    <text class="flow__stage flow__stage--end" x="335" y="192">{{ END.name }}</text>
  </svg>
</template>

<style scoped src="./flow.css"></style>
