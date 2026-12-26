<script setup lang="ts">
import { AGENT_BASE } from './config'
import FlowNode from './FlowNode.vue'
import FlowTrail from './FlowTrail.vue'
import { stepState } from './stepPlayback'
import type { StepPlayback } from './types'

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

// The request is the first step and runs through both inputs; each stop is one step after it.
const WIDE_LINE =
  'M160,130 C220,130 220,170 278,170 M160,210 C220,210 220,170 278,170 M278,170 H1180'
const WIDE_STRETCHES = [
  { from: 150, to: 284 },
  ...WIDE_STOPS.map(({ x }, index) => ({ from: x, to: WIDE_STOPS[index + 1]?.x ?? 1180 }))
]
const NARROW_LINE = 'M56,104 C44,104 37,112 37,128 V694 M56,144 C44,144 37,150 37,162'
const NARROW_STRETCHES = [
  { from: 100, to: 204 },
  ...NARROW_STOPS.map(({ y }) => ({ from: y, to: y + 70 }))
]
</script>

<template>
  <svg class="flow flow--wide" viewBox="-1 0 1202 290" role="group" :aria-label="DESCRIPTION">
    <a :href="AGENT_BASE.url">
      <text class="flow__stage inline-link" x="284" y="22">{{ AGENT_BASE.name }}</text>
    </a>
    <text class="flow__detail" x="442" y="27">my own skillset</text>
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
    <path class="flow__line" :d="WIDE_LINE" />
    <FlowTrail
      :path="WIDE_LINE"
      :stretches="WIDE_STRETCHES"
      direction="across"
      :playback="playback"
    />
    <FlowNode
      v-for="{ name, y } in INPUTS"
      :key="`${name} stop`"
      :x="162"
      :y="y"
      :state="stepState(0, playback.explainedCount)"
      :is-running="playback.isRunning"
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
      <FlowNode
        :x="x"
        :y="170"
        :state="stepState(index + 1, playback.explainedCount)"
        :is-running="playback.isRunning"
      />
      <text class="flow__stage flow__stage--small flow__stage--middle" :x="x" y="206">
        {{ name }}
      </text>
    </g>
    <FlowNode
      :x="1180"
      :y="170"
      :state="playback.explainedCount > WIDE_STOPS.length ? 'explained' : 'waiting'"
      :is-running="playback.isRunning"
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

  <svg class="flow flow--narrow" viewBox="0 0 335 700" role="group" :aria-label="DESCRIPTION">
    <a :href="AGENT_BASE.url">
      <text class="flow__stage inline-link" x="66" y="20">{{ AGENT_BASE.name }}</text>
    </a>
    <text class="flow__detail" x="66" y="52">my own skillset</text>
    <text class="flow__stage flow__stage--small" x="80" y="104">Chat request</text>
    <text class="flow__stage flow__stage--small" x="80" y="144">Sentry report</text>
    <path class="flow__line" :d="NARROW_LINE" />
    <FlowTrail
      :path="NARROW_LINE"
      :stretches="NARROW_STRETCHES"
      direction="down"
      :playback="playback"
    />
    <FlowNode
      v-for="y in [104, 144]"
      :key="y"
      :x="61"
      :y="y"
      :state="stepState(0, playback.explainedCount)"
      :is-running="playback.isRunning"
    />
    <path
      class="flow__line"
      d="M31,554 H19 C12,554 7,549 7,542 V426 C7,419 12,414 19,414 H25 M19,409 L25,414 L19,419"
    />
    <g v-for="({ name, skills, y }, index) in NARROW_STOPS" :key="name">
      <FlowNode
        :x="37"
        :y="y"
        :state="stepState(index + 1, playback.explainedCount)"
        :is-running="playback.isRunning"
      />
      <text class="flow__stage flow__stage--small" x="66" :y="y">{{ name }}</text>
      <text class="flow__detail" x="66" :y="y + 28">{{ skills }}</text>
    </g>
    <FlowNode
      :x="37"
      :y="694"
      :state="playback.explainedCount > NARROW_STOPS.length ? 'explained' : 'waiting'"
      :is-running="playback.isRunning"
      is-end
    />
    <text class="flow__stage flow__stage--small" x="66" y="694">Merge</text>
  </svg>
</template>

<style scoped src="./flow.css"></style>
<style scoped src="./inlineLink.css"></style>
