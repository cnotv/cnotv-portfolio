<script setup lang="ts">
import FlowNode from './FlowNode.vue'
import FlowTrail from './FlowTrail.vue'
import type { StepPlayback, TrailStretch } from './types'

defineProps<{ playback: StepPlayback }>()

const DESCRIPTION =
  'A request in the chat or a Sentry report starts the agent, which asks if anything is unclear, writes the issue, draws the design, writes the tests and the code, and opens a draft pull request. When a check fails, it fixes the code and repeats the checks. It then marks the pull request ready to merge. The agent-base skills start, start-issue, ui, open-pr, verify and finish-change guide the steps.'

const INPUTS = [
  { name: 'Chat request', y: 130 },
  { name: 'Sentry report', y: 210 }
]
const WIDE_STOPS = [
  { name: 'Start', skills: ['start'], x: 284 },
  { name: 'Issue', skills: ['start-issue'], x: 414 },
  { name: 'Design', skills: ['ui'], x: 544 },
  { name: 'Build', skills: [], x: 674 },
  { name: 'Draft PR', skills: ['open-pr'], x: 804 },
  { name: 'Check', skills: ['verify', 'finish-change'], x: 934 },
  { name: 'Ready', skills: ['open-pr'], x: 1064 }
]
const NARROW_STOPS = [
  { name: 'Start', skills: 'start, asks if unclear', y: 204 },
  { name: 'Issue', skills: 'start-issue', y: 274 },
  { name: 'Design', skills: 'ui', y: 344 },
  { name: 'Build', skills: 'tests, then code', y: 414 },
  { name: 'Draft PR', skills: 'open-pr', y: 484 },
  { name: 'Check', skills: 'verify, finish-change', y: 554 },
  { name: 'Ready', skills: 'open-pr', y: 624 }
]

const WIDE_END_X = 1180
const NARROW_END_Y = 694

// Both inputs are the request, so their lines run into the start together.
const WIDE_STRETCHES: TrailStretch[] = [
  INPUTS.map(({ y }) => `M284,170 H278 C220,170 220,${y} 160,${y}`),
  ...WIDE_STOPS.map(({ x }, index) => [`M${WIDE_STOPS[index + 1]?.x ?? WIDE_END_X},170 H${x}`])
]
const NARROW_STRETCHES: TrailStretch[] = [
  ['M37,204 V128 C37,112 44,104 56,104', 'M37,204 V162 C37,150 44,144 56,144'],
  ...NARROW_STOPS.map(({ y }, index) => [`M37,${NARROW_STOPS[index + 1]?.y ?? NARROW_END_Y} V${y}`])
]
</script>

<template>
  <svg class="flow flow--wide" viewBox="-1 50 1202 240" role="group" :aria-label="DESCRIPTION">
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
    <FlowTrail :stretches="WIDE_STRETCHES" :playback="playback" />
    <FlowNode
      v-for="{ name, y } in INPUTS"
      :key="`${name} stop`"
      :x="162"
      :y="y"
      :step="0"
      label="Request"
      :playback="playback"
    />
    <g v-for="({ name, skills, x }, index) in WIDE_STOPS" :key="name">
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
      :x="WIDE_END_X"
      :y="170"
      :step="WIDE_STOPS.length + 1"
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
  </svg>

  <svg class="flow flow--narrow" viewBox="0 88 335 616" role="group" :aria-label="DESCRIPTION">
    <text class="flow__stage flow__stage--small" x="80" y="104">Chat request</text>
    <text class="flow__stage flow__stage--small" x="80" y="144">Sentry report</text>
    <FlowTrail :stretches="NARROW_STRETCHES" :playback="playback" />
    <FlowNode
      v-for="y in [104, 144]"
      :key="y"
      :x="61"
      :y="y"
      :step="0"
      label="Request"
      :playback="playback"
    />
    <path
      class="flow__line"
      d="M31,554 H19 C12,554 7,549 7,542 V426 C7,419 12,414 19,414 H25 M19,409 L25,414 L19,419"
    />
    <g v-for="({ name, skills, y }, index) in NARROW_STOPS" :key="name">
      <FlowNode :x="37" :y="y" :step="index + 1" :label="name" :playback="playback" />
      <text class="flow__stage flow__stage--small" x="66" :y="y">{{ name }}</text>
      <text class="flow__detail" x="66" :y="y + 28">{{ skills }}</text>
    </g>
    <FlowNode
      :x="37"
      :y="NARROW_END_Y"
      :step="NARROW_STOPS.length + 1"
      label="Merge"
      :playback="playback"
      is-end
    />
    <text class="flow__stage flow__stage--small" x="66" y="694">Merge</text>
  </svg>
</template>

<style scoped src="./flow.css"></style>
