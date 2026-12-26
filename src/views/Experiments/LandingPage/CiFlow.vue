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
  narrowY: 104 + index * 36
}))
// The last stop is drawn on its own, because its name ends where the drawing does.
const STAGES = [
  { name: 'Merge', wideX: 640, narrowY: 408 },
  { name: 'Image', wideX: 790, narrowY: 460 },
  { name: 'Deploy', wideX: 930, narrowY: 512 }
]
const END = { name: 'Monitoring', wideX: 1191, narrowY: 564 }
const STOPS = [...STAGES, END]

// The checks follow the pull request, and the merge follows them.
const FIRST_CHECK = 1
const FIRST_STAGE = FIRST_CHECK + CHECKS.length
/** How far down the pull request's own part of the line goes, in the narrow drawing. */
const NARROW_REQUEST_END = 66

// The last check takes the line to the merge.
const WIDE_STRETCHES: TrailStretch[] = [
  { path: 'M9,160 H190', from: 9, to: 190 },
  ...CHECKS.map(({ wideY, resumeX }, index) => {
    const isLast = index === CHECKS.length - 1
    const branch = `M190,160 C240,160 240,${wideY} 290,${wideY} M${resumeX},${wideY} H480 C530,${wideY} 530,160 580,160`
    return {
      path: `${branch}${isLast ? ' H640' : ''}`,
      from: 190,
      to: isLast ? 640 : 580
    }
  }),
  ...STAGES.map(({ wideX }, index) => {
    const to = STOPS[index + 1].wideX
    return { path: `M${wideX},160 H${to}`, from: wideX, to }
  })
]
// A branch leaves the line level with its check, so a stretch ends just below it.
const NARROW_STRETCHES: TrailStretch[] = [
  { path: `M7,20 V${NARROW_REQUEST_END}`, from: 20, to: NARROW_REQUEST_END },
  ...CHECKS.map(({ narrowY }, index) => {
    const from = CHECKS[index - 1]?.narrowY ?? NARROW_REQUEST_END
    const to = index === CHECKS.length - 1 ? STAGES[0].narrowY : narrowY + 3
    return { path: `M7,${from} V${to} M7,${narrowY} H40`, from, to }
  }),
  ...STAGES.map(({ narrowY }, index) => {
    const to = STOPS[index + 1].narrowY
    return { path: `M7,${narrowY} V${to}`, from: narrowY, to }
  })
]
</script>

<template>
  <svg class="flow flow--wide" viewBox="-1 -44 1202 364" role="group" :aria-label="DESCRIPTION">
    <FlowTrail :stretches="WIDE_STRETCHES" direction="across" :playback="playback" />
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

  <svg class="flow flow--narrow" viewBox="-3 0 338 584" role="group" :aria-label="DESCRIPTION">
    <FlowTrail :stretches="NARROW_STRETCHES" direction="down" :playback="playback" />
    <FlowNode :x="7" :y="20" :step="0" :label="CI_REQUEST.name" :playback="playback" />
    <text class="flow__stage" x="32" y="20">{{ CI_REQUEST.name }}</text>
    <text class="flow__stage flow__stage--small" x="40" y="66">Quality assurance</text>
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
