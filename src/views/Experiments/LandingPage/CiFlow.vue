<script setup lang="ts">
const DESCRIPTION =
  'A pull request runs linters, tests, Lighthouse, a container image build, a preview deployment, and images and videos side by side. Then it is merged, the image is built and the site is deployed.'

// Where each check's line picks up again after its name, in the wide drawing.
const CHECKS = [
  { name: 'Linters', wideY: 20, resumeX: 400, narrowY: 72 },
  { name: 'Tests', wideY: 60, resumeX: 386, narrowY: 108 },
  { name: 'Lighthouse', wideY: 100, resumeX: 436, narrowY: 144 },
  { name: 'Container image', wideY: 140, resumeX: 480, narrowY: 180 },
  { name: 'Preview', wideY: 180, resumeX: 408, narrowY: 216 },
  { name: 'Images and videos', wideY: 220, resumeX: 495, narrowY: 252 }
]
const STAGES = [
  { name: 'Merge', wideX: 712, narrowY: 304 },
  { name: 'Image', wideX: 904, narrowY: 356 }
]
</script>

<template>
  <svg class="flow flow--wide" viewBox="-1 0 1202 240" role="img" :aria-label="DESCRIPTION">
    <path class="flow__line" d="M12,120 H210 M640,120 H706 M718,120 H898 M910,120 H1188" />
    <g v-for="{ name, wideY, resumeX } in CHECKS" :key="name">
      <path
        class="flow__line"
        :d="`M210,120 C260,120 260,${wideY} 310,${wideY} M${resumeX},${wideY} H540 C590,${wideY} 590,120 640,120`"
      />
      <text class="flow__detail" x="326" :y="wideY">{{ name }}</text>
    </g>
    <circle class="flow__line" cx="6" cy="120" r="6" />
    <text class="flow__stage" x="0" y="164">Pull request</text>
    <g v-for="{ name, wideX } in STAGES" :key="name">
      <circle class="flow__line" :cx="wideX" cy="120" r="6" />
      <text class="flow__stage" :x="wideX - 6" y="164">{{ name }}</text>
    </g>
    <circle class="flow__end" cx="1194" cy="120" r="6" />
    <text class="flow__stage flow__stage--end" x="1200" y="164">Deploy</text>
  </svg>

  <svg class="flow flow--narrow" viewBox="0 0 335 428" role="img" :aria-label="DESCRIPTION">
    <path class="flow__line" d="M7,26 V298 M7,310 V350 M7,362 V402" />
    <circle class="flow__line" cx="7" cy="20" r="6" />
    <text class="flow__stage" x="32" y="20">Pull request</text>
    <g v-for="{ name, narrowY } in CHECKS" :key="name">
      <path class="flow__line" :d="`M7,${narrowY} H40`" />
      <text class="flow__detail" x="52" :y="narrowY">{{ name }}</text>
    </g>
    <g v-for="{ name, narrowY } in STAGES" :key="name">
      <circle class="flow__line" cx="7" :cy="narrowY" r="6" />
      <text class="flow__stage" x="32" :y="narrowY">{{ name }}</text>
    </g>
    <circle class="flow__end" cx="7" cy="408" r="6" />
    <text class="flow__stage" x="32" y="408">Deploy</text>
  </svg>
</template>

<style scoped src="./flow.css"></style>
