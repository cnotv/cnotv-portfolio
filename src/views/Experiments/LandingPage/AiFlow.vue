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
  { name: 'Start', skills: 'start, asks if unclear', y: 82 },
  { name: 'Issue', skills: 'start-issue', y: 118 },
  { name: 'Design', skills: 'ui', y: 154 },
  { name: 'Build', skills: 'tests, then code', y: 190 },
  { name: 'Draft PR', skills: 'open-pr', y: 226 },
  { name: 'Check', skills: 'verify, finish-change', y: 262 },
  { name: 'Ready', skills: 'open-pr', y: 298 }
]

const WIDE_END_X = 1180
const NARROW_END_Y = 334

// Both inputs are the request, so their lines run into the start together.
const WIDE_STRETCHES: TrailStretch[] = [
  INPUTS.map(({ y }) => `M284,170 H278 C220,170 220,${y} 160,${y}`),
  ...WIDE_STOPS.map(({ x }, index) => [`M${WIDE_STOPS[index + 1]?.x ?? WIDE_END_X},170 H${x}`])
]
const NARROW_STRETCHES: TrailStretch[] = [
  ['M37,82 V38 C37,22 44,14 56,14', 'M37,82 V60 C37,48 44,42 56,42'],
  ...NARROW_STOPS.map(({ y }, index) => [`M37,${NARROW_STOPS[index + 1]?.y ?? NARROW_END_Y} V${y}`])
]
</script>

<template>
  <svg
    class="flow flow--wide"
    viewBox="-1 50 1202 240"
    preserveAspectRatio="xMinYMid"
    role="group"
    :aria-label="DESCRIPTION"
  >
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

  <svg
    class="flow flow--narrow"
    viewBox="0 0 335 348"
    preserveAspectRatio="xMinYMid"
    role="group"
    :aria-label="DESCRIPTION"
  >
    <text class="flow__stage flow__stage--small" x="80" y="14">Chat request</text>
    <text class="flow__stage flow__stage--small" x="80" y="42">Sentry report</text>
    <FlowTrail :stretches="NARROW_STRETCHES" :playback="playback" />
    <FlowNode
      v-for="y in [14, 42]"
      :key="y"
      :x="61"
      :y="y"
      :step="0"
      label="Request"
      :playback="playback"
    />
    <path
      class="flow__line"
      d="M31,262 H19 C12,262 7,257 7,250 V202 C7,195 12,190 19,190 H25 M19,185 L25,190 L19,195"
    />
    <g v-for="({ name, skills, y }, index) in NARROW_STOPS" :key="name">
      <FlowNode :x="37" :y="y" :step="index + 1" :label="name" :playback="playback" />
      <text class="flow__stage flow__stage--small" x="66" :y="y">{{ name }}</text>
      <text class="flow__detail" x="162" :y="y">{{ skills }}</text>
    </g>
    <FlowNode
      :x="37"
      :y="NARROW_END_Y"
      :step="NARROW_STOPS.length + 1"
      label="Merge"
      :playback="playback"
      is-end
    />
    <text class="flow__stage flow__stage--small" x="66" :y="NARROW_END_Y">Merge</text>
  </svg>
</template>

<style scoped src="./flow.css"></style>
