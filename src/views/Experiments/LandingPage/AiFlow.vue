<script setup lang="ts">
import { AGENT_BASE } from './config'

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
    <path
      class="flow__line"
      d="M160,130 C220,130 220,170 278,170 M160,210 C220,210 220,170 278,170"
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
      <circle class="flow__line" :cx="x" cy="170" r="6" />
      <path
        class="flow__line"
        :d="`M${x + 6},170 H${index === WIDE_STOPS.length - 1 ? 1174 : x + 124}`"
      />
      <text class="flow__stage flow__stage--small flow__stage--middle" :x="x" y="206">
        {{ name }}
      </text>
    </g>
    <circle class="flow__end" cx="1180" cy="170" r="6" />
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
    <text class="flow__stage flow__stage--small" x="66" y="104">Chat request</text>
    <text class="flow__stage flow__stage--small" x="66" y="144">Sentry report</text>
    <path
      class="flow__line"
      d="M56,104 C44,104 37,112 37,128 V198 M56,144 C44,144 37,150 37,162 M31,554 H19 C12,554 7,549 7,542 V426 C7,419 12,414 19,414 H26 M20,409 L26,414 L20,419"
    />
    <g v-for="{ name, skills, y } in NARROW_STOPS" :key="name">
      <circle class="flow__line" cx="37" :cy="y" r="6" />
      <path class="flow__line" :d="`M37,${y + 6} V${y + 64}`" />
      <text class="flow__stage flow__stage--small" x="66" :y="y">{{ name }}</text>
      <text class="flow__detail" x="66" :y="y + 28">{{ skills }}</text>
    </g>
    <circle class="flow__end" cx="37" cy="694" r="6" />
    <text class="flow__stage flow__stage--small" x="66" y="694">Merge</text>
  </svg>
</template>

<style scoped src="./flow.css"></style>
<style scoped src="./inlineLink.css"></style>
