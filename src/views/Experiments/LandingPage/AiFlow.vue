<script setup lang="ts">
import FlowNode from './FlowNode.vue'
import FlowTrail from './FlowTrail.vue'
import FlowWindow from './FlowWindow.vue'
import type { FlowBox, FlowPoint, StepPlayback, TrailStretch } from './types'

defineProps<{ playback: StepPlayback }>()

const BOX: FlowBox = { x: -1, y: 50, width: 1202, height: 240 }
const DESCRIPTION =
  'A request in the chat or a Sentry report starts the agent, which asks if anything is unclear, writes the issue, draws the design, writes the tests and the code, and opens a draft pull request. When a check fails, it fixes the code and repeats the checks. It then marks the pull request ready to merge. The agent-base skills start, start-issue, ui, open-pr, verify and finish-change guide the steps.'

const INPUTS = [
  { name: 'Chat request', y: 130 },
  { name: 'Sentry report', y: 210 }
]
const SKILLED_STOPS = [
  { name: 'Start', skills: ['start'], x: 284 },
  { name: 'Issue', skills: ['start-issue'], x: 414 },
  { name: 'Design', skills: ['ui'], x: 544 },
  { name: 'Build', skills: [], x: 674 },
  { name: 'Draft PR', skills: ['open-pr'], x: 804 },
  { name: 'Check', skills: ['verify', 'finish-change'], x: 934 },
  { name: 'Ready', skills: ['open-pr'], x: 1064 }
]
const END_X = 1180
const LINE_Y = 170
const STOPS: FlowPoint[] = [162, ...SKILLED_STOPS.map(({ x }) => x), END_X].map((x) => ({
  x,
  y: LINE_Y
}))

// Both inputs are the request, so their lines run into the start together.
const STRETCHES: TrailStretch[] = [
  INPUTS.map(({ y }) => `M284,170 H278 C220,170 220,${y} 160,${y}`),
  ...SKILLED_STOPS.map(({ x }, index) => [`M${SKILLED_STOPS[index + 1]?.x ?? END_X},170 H${x}`])
]
</script>

<template>
  <FlowWindow :description="DESCRIPTION" :box="BOX" :stops="STOPS" :playback="playback">
    <path class="flow__feed" d="M284,58 H1064" />
    <text
      v-for="{ name, y } in INPUTS"
      :key="name"
      class="flow__stage flow__stage--small"
      x="0"
      :y="y"
    >
      {{ name }}
    </text>
    <FlowTrail :stretches="STRETCHES" :playback="playback" />
    <FlowNode
      v-for="{ name, y } in INPUTS"
      :key="`${name} stop`"
      :x="162"
      :y="y"
      :step="0"
      label="Request"
      :playback="playback"
    />
    <g v-for="({ name, skills, x }, index) in SKILLED_STOPS" :key="name">
      <path
        v-if="skills.length"
        class="flow__feed"
        :d="`M${x},58 V150 M${x - 4},145 L${x},150 L${x + 4},145`"
      />
      <text
        v-for="(skill, line) in skills"
        :key="skill"
        class="flow__detail"
        :x="x + 8"
        :y="86 + line * 28"
      >
        {{ skill }}
      </text>
      <FlowNode :x="x" :y="170" :step="index + 1" :label="name" :playback="playback" />
      <text class="flow__stage flow__stage--small flow__stage--middle" :x="x" y="206">
        {{ name }}
      </text>
    </g>
    <FlowNode
      :x="END_X"
      :y="170"
      :step="SKILLED_STOPS.length + 1"
      label="Merge"
      :playback="playback"
      is-end
    />
    <text class="flow__stage flow__stage--small flow__stage--end" x="1200" y="206">Merge</text>
    <text class="flow__detail flow__detail--middle" x="284" y="236">asks if unclear</text>
    <path
      class="flow__line"
      d="M934,228 V250 Q934,258 926,258 H682 Q674,258 674,250 V228 M669,234 L674,228 L679,234"
    />
    <text class="flow__detail flow__detail--middle" x="804" y="276">fix and repeat checks</text>
  </FlowWindow>
</template>

<style scoped src="./flow.css"></style>
