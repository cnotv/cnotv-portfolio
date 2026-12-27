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
// On a phone the workflow takes two rows, and the line goes back to the left between them.
const NARROW_INPUTS = [
  { name: 'Chat request', y: 12 },
  { name: 'Sentry report', y: 40 }
]
const NARROW_STOPS = [
  { name: 'Start', skills: ['start'], x: 168, y: 26 },
  { name: 'Issue', skills: ['start-issue'], x: 230, y: 26 },
  { name: 'Design', skills: ['ui'], x: 291, y: 26 },
  { name: 'Build', skills: [], x: 25, y: 128 },
  { name: 'Draft PR', skills: ['open-pr'], x: 96, y: 128 },
  { name: 'Check', skills: ['verify', 'finish-change'], x: 169, y: 128 },
  { name: 'Ready', skills: ['open-pr'], x: 237, y: 128 }
]
const NARROW_END = { x: 326, y: 128 }

const WIDE_END_X = 1180

// Both inputs are the request, so their lines run into the start together.
const WIDE_STRETCHES: TrailStretch[] = [
  INPUTS.map(({ y }) => `M284,170 H278 C220,170 220,${y} 160,${y}`),
  ...WIDE_STOPS.map(({ x }, index) => [`M${WIDE_STOPS[index + 1]?.x ?? WIDE_END_X},170 H${x}`])
]
const NARROW_STRETCHES: TrailStretch[] = [
  NARROW_INPUTS.map(({ y }) => `M168,26 H164 C148,26 148,${y} 134,${y}`),
  ...[...NARROW_STOPS.slice(1), NARROW_END].map(({ x, y }, index) => {
    const from = NARROW_STOPS[index]
    return [from.y === y ? `M${x},${y} H${from.x}` : `M${x},${y} H3 V88 H332 V${from.y} H${from.x}`]
  })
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
    viewBox="-1 0 338 204"
    preserveAspectRatio="xMinYMid"
    role="group"
    :aria-label="DESCRIPTION"
  >
    <text
      v-for="{ name, y } in NARROW_INPUTS"
      :key="name"
      class="flow__stage flow__stage--small"
      x="0"
      :y="y"
    >
      {{ name }}
    </text>
    <FlowTrail :stretches="NARROW_STRETCHES" :playback="playback" />
    <FlowNode
      v-for="{ name, y } in NARROW_INPUTS"
      :key="`${name} stop`"
      :x="130"
      :y="y"
      :step="0"
      label="Request"
      :playback="playback"
    />
    <path
      class="flow__line"
      d="M169,112 V108 Q169,102 163,102 H31 Q25,102 25,108 V113 M20,108 L25,113 L30,108"
    />
    <g v-for="({ name, skills, x, y }, index) in NARROW_STOPS" :key="name">
      <FlowNode :x="x" :y="y" :step="index + 1" :label="name" :playback="playback" />
      <text class="flow__stage flow__stage--small flow__stage--middle" :x="x" :y="y + 26">
        {{ name }}
      </text>
      <text
        v-for="(skill, line) in skills"
        :key="skill"
        class="flow__detail flow__detail--fine flow__detail--middle"
        :x="x"
        :y="y + 46 + line * 16"
      >
        {{ skill }}
      </text>
    </g>
    <FlowNode
      :x="NARROW_END.x"
      :y="NARROW_END.y"
      :step="NARROW_STOPS.length + 1"
      label="Merge"
      :playback="playback"
      is-end
    />
    <text class="flow__stage flow__stage--small flow__stage--end" x="335" :y="NARROW_END.y + 26">
      Merge
    </text>
  </svg>
</template>

<style scoped src="./flow.css"></style>
