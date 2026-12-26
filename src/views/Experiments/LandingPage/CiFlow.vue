<script setup lang="ts">
import FlowNode from './FlowNode.vue'
import FlowTrail from './FlowTrail.vue'
import { stepState } from './stepPlayback'
import type { StepPlayback } from './types'

defineProps<{ playback: StepPlayback }>()

const DESCRIPTION =
  'A pull request runs linters, tests, Lighthouse, a container image build, a preview deployment, and images and videos side by side. Then it is merged, the image is built and the site is deployed.'

// Where each check's line picks up again after its name, in the wide drawing.
const CHECKS = [
  { name: 'Linters', wideY: 20, resumeX: 414, narrowY: 72 },
  { name: 'Tests', wideY: 60, resumeX: 400, narrowY: 108 },
  { name: 'Lighthouse', wideY: 100, resumeX: 450, narrowY: 144 },
  { name: 'Container image', wideY: 140, resumeX: 494, narrowY: 180 },
  { name: 'Preview', wideY: 180, resumeX: 422, narrowY: 216 },
  { name: 'Images and videos', wideY: 220, resumeX: 509, narrowY: 252 }
]
const STAGES = [
  { name: 'Merge', wideX: 712, narrowY: 304 },
  { name: 'Image', wideX: 904, narrowY: 356 }
]

const WIDE_LINE = [
  'M12,120 H210 M640,120 H706 M718,120 H898 M910,120 H1188',
  ...CHECKS.map(
    ({ wideY, resumeX }) =>
      `M210,120 C260,120 260,${wideY} 310,${wideY} M${resumeX},${wideY} H540 C590,${wideY} 590,120 640,120`
  )
].join(' ')
const WIDE_STRETCHES = [
  { from: 6, to: 712 },
  { from: 712, to: 904 },
  { from: 904, to: 1194 }
]
const NARROW_LINE = [
  'M7,26 V298 M7,310 V350 M7,362 V402',
  ...CHECKS.map(({ narrowY }) => `M7,${narrowY} H40`)
].join(' ')
const NARROW_STRETCHES = [
  { from: 20, to: 304 },
  { from: 304, to: 356 },
  { from: 356, to: 408 }
]
</script>

<template>
  <svg class="flow flow--wide" viewBox="-1 0 1202 240" role="img" :aria-label="DESCRIPTION">
    <path class="flow__line" :d="WIDE_LINE" />
    <FlowTrail
      :path="WIDE_LINE"
      :stretches="WIDE_STRETCHES"
      direction="across"
      :playback="playback"
    />
    <g v-for="{ name, wideY } in CHECKS" :key="name">
      <FlowNode
        :x="319"
        :y="wideY"
        :state="stepState(0, playback.explainedCount)"
        :is-running="playback.isRunning"
      />
      <text class="flow__detail" x="338" :y="wideY">{{ name }}</text>
    </g>
    <FlowNode :x="9" :y="120" state="explained" :is-running="playback.isRunning" />
    <text class="flow__stage" x="0" y="164">Pull request</text>
    <g v-for="({ name, wideX }, index) in STAGES" :key="name">
      <FlowNode
        :x="wideX"
        :y="120"
        :state="stepState(index + 1, playback.explainedCount)"
        :is-running="playback.isRunning"
      />
      <text class="flow__stage" :x="wideX - 9" y="164">{{ name }}</text>
    </g>
    <FlowNode
      :x="1191"
      :y="120"
      :state="stepState(STAGES.length + 1, playback.explainedCount)"
      :is-running="playback.isRunning"
      is-end
    />
    <text class="flow__stage flow__stage--end" x="1200" y="164">Deploy</text>
  </svg>

  <svg class="flow flow--narrow" viewBox="-3 0 338 428" role="img" :aria-label="DESCRIPTION">
    <path class="flow__line" :d="NARROW_LINE" />
    <FlowTrail
      :path="NARROW_LINE"
      :stretches="NARROW_STRETCHES"
      direction="down"
      :playback="playback"
    />
    <FlowNode :x="7" :y="20" state="explained" :is-running="playback.isRunning" />
    <text class="flow__stage" x="32" y="20">Pull request</text>
    <g v-for="{ name, narrowY } in CHECKS" :key="name">
      <FlowNode
        :x="49"
        :y="narrowY"
        :state="stepState(0, playback.explainedCount)"
        :is-running="playback.isRunning"
      />
      <text class="flow__detail" x="70" :y="narrowY">{{ name }}</text>
    </g>
    <g v-for="({ name, narrowY }, index) in STAGES" :key="name">
      <FlowNode
        :x="7"
        :y="narrowY"
        :state="stepState(index + 1, playback.explainedCount)"
        :is-running="playback.isRunning"
      />
      <text class="flow__stage" x="32" :y="narrowY">{{ name }}</text>
    </g>
    <FlowNode
      :x="7"
      :y="408"
      :state="stepState(STAGES.length + 1, playback.explainedCount)"
      :is-running="playback.isRunning"
      is-end
    />
    <text class="flow__stage" x="32" y="408">Deploy</text>
  </svg>
</template>

<style scoped src="./flow.css"></style>
