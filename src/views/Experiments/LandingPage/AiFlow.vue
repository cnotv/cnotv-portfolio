<script setup lang="ts">
import { AGENT_BASE } from './config'

const DESCRIPTION =
  'An issue starts Claude Code, which writes the tests and the code, verifies them and opens a pull request. When a check fails, it fixes the code and repeats the checks. The agent-base skills start, start-issue, ui, verify, finish-change and open-pr guide each step.'

const WIDE_SKILLS = [
  { names: ['start', 'start-issue'], x: 326 },
  { names: ['ui'], x: 634 },
  { names: ['verify', 'finish-change'], x: 942 },
  { names: ['open-pr'], x: 1130 }
]
const WIDE_STOPS = [6, 314, 622, 930]
const NARROW_STOPS = [
  { name: 'Issue', skills: '', y: 110 },
  { name: 'Claude Code', skills: 'start, start-issue', y: 160 },
  { name: 'Test-driven code', skills: 'ui', y: 246 },
  { name: 'Verification', skills: 'verify, finish-change', y: 354 }
]
</script>

<template>
  <svg class="flow flow--wide" viewBox="-1 0 1202 216" role="group" :aria-label="DESCRIPTION">
    <a class="flow__link" :href="AGENT_BASE.url">
      <text class="flow__stage" x="308" y="22">{{ AGENT_BASE.name }}</text>
    </a>
    <text class="flow__detail" x="466" y="27">my own skillset</text>
    <path
      class="flow__feed"
      d="M314,58 H1118 M314,58 V159 M310,154 L314,159 L318,154 M622,58 V159 M618,154 L622,159 L626,154 M930,58 V159 M926,154 L930,159 L934,154 M1118,58 V146 M1114,141 L1118,146 L1122,141"
    />
    <g v-for="{ names, x } in WIDE_SKILLS" :key="x">
      <text
        v-for="(name, index) in names"
        :key="name"
        class="flow__detail"
        :x="x"
        :y="86 + index * 28"
      >
        {{ name }}
      </text>
    </g>
    <path
      class="flow__line"
      d="M12,170 H308 M320,170 H616 M628,170 H924 M936,170 H1020 M1014,165 L1020,170 L1014,175 M930,176 V202 C930,209 925,214 918,214 H634 C627,214 622,209 622,202 V181 M617,187 L622,181 L627,187"
    />
    <circle v-for="x in WIDE_STOPS" :key="x" class="flow__line" :cx="x" cy="170" r="6" />
    <text class="flow__detail" x="646" y="195">fix and repeat checks</text>
    <text class="flow__stage flow__stage--end" x="1200" y="170">Pull request</text>
  </svg>

  <svg class="flow flow--narrow" viewBox="0 0 335 484" role="group" :aria-label="DESCRIPTION">
    <a class="flow__link" :href="AGENT_BASE.url">
      <text class="flow__stage" x="66" y="20">{{ AGENT_BASE.name }}</text>
    </a>
    <text class="flow__detail" x="66" y="52">my own skillset</text>
    <path
      class="flow__line"
      d="M37,116 V154 M37,166 V240 M37,252 V348 M37,360 V434 M31,354 H19 C12,354 7,349 7,342 V258 C7,251 12,246 19,246 H26 M20,241 L26,246 L20,251"
    />
    <g v-for="{ name, skills, y } in NARROW_STOPS" :key="name">
      <circle class="flow__line" cx="37" :cy="y" r="6" />
      <text class="flow__stage" x="66" :y="y">{{ name }}</text>
      <text v-if="skills" class="flow__detail" x="66" :y="y + 32">{{ skills }}</text>
    </g>
    <text class="flow__detail" x="66" y="310">↑ fix and repeat checks</text>
    <circle class="flow__end" cx="37" cy="440" r="6" />
    <text class="flow__stage" x="66" y="440">Pull request</text>
    <text class="flow__detail" x="66" y="472">open-pr</text>
  </svg>
</template>

<style scoped src="./flow.css"></style>
