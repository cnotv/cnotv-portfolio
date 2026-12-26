import type { ObjectLook, ObjectShape, SideProject, WorkStep } from './types'

export const OWNER_NAME = ['Giuseppe', 'Leo']
export const OWNER_ROLE = 'Senior Web Developer'
export const OWNER_PLACE = 'in Potsdam'

export const HERO_PHOTO = {
  wide: '/hero/garden-1280.webp 1280w, /hero/garden-2000.webp 2000w',
  portrait: '/hero/garden-portrait-760.webp',
  fallback: '/hero/garden-1280.webp',
  width: 2000,
  height: 1125,
  alt: 'The terraced gardens of Sanssouci in Potsdam in evening light, with a pond in front.'
}

export const CI_TITLE = 'Continuous delivery'
export const CI_LEAD =
  'I work with Kubernetes, Docker and Helm daily. I keep pipelines slim and fast, and every pull request comes with a preview deployment, screenshots and a recording as evidence.'
export const CI_LINK = {
  label: 'View the workflows',
  url: 'https://github.com/cnotv/cnotv-portfolio/tree/main/.github/workflows'
}
export const CI_STEPS: WorkStep[] = [
  {
    name: 'Checks',
    text: 'GitHub Actions validates every pull request, and Lighthouse scores performance, SEO and accessibility. The container image is also built, without being published, so that build failures surface before deployment.'
  },
  {
    name: 'Merge',
    text: 'The main branch accepts only changes that are up to date and have passed every check. Each merge triggers a deployment.'
  },
  {
    name: 'Image',
    text: 'The tests run again before the site is built into a container image and its source maps are uploaded to Sentry. Build secrets are mounted for that step only and never stored in the image.'
  },
  {
    name: 'Deploy',
    text: 'The workflow connects to the server over SSH, pulls the new image and recreates the container. Lighthouse then audits the live page.'
  }
]

export const AI_TITLE = 'AI-assisted development'
export const AGENT_BASE = { name: 'agent-base', url: 'https://github.com/cnotv/agent-base' }
/** The text on either side of the agent-base link. */
export const AI_LEAD = {
  before: 'Every repository builds on ',
  after:
    ', my own set of rules and skills, which lets an agent deliver consistent results from a short brief.'
}
export const AI_STEPS: WorkStep[] = [
  {
    name: 'Request',
    text: 'Work starts with a feature request in the chat, or with a Sentry report of an error in production.'
  },
  {
    name: 'Start',
    text: 'The request is sorted into a workflow. If anything is unclear, the agent asks before going on.'
  },
  {
    name: 'Issue',
    text: 'The issue records what and why, and a dedicated branch is created from main.'
  },
  {
    name: 'Design',
    text: 'Interface changes are drawn in Designo first, in light and dark, before any code is written.'
  },
  {
    name: 'Build',
    text: 'Tests are written first and seen to fail, then the smallest code that passes them. Lint rules enforce typed, functional and documented code.'
  },
  {
    name: 'Draft PR',
    text: 'A draft pull request opens at the first commit and records the decisions.'
  },
  {
    name: 'Check',
    text: 'The agent runs the app, looks at screenshots and runs the same checks as CI. Failures are fixed at the root cause.'
  },
  {
    name: 'Ready',
    text: 'A screenshot, a recording and a manual test are added, the pull request is marked ready, and I merge it.'
  }
]

/** Reading time of an explanation: a moment to notice it, then its words at a calm pace. */
export const STEP_SETTLE_SECONDS = 2
export const STEP_WORDS_PER_SECOND = 4
/** The steps play while they cross the middle half of the screen, as an observer's root margin. */
export const STEP_PLAY_AREA = '-25% 0px'

export const QUALITY_TITLE = 'Quality assurance'
export const QUALITY_CHECKS: WorkStep[] = [
  {
    name: 'Static analysis',
    text: 'ESLint, Stylelint, Prettier and TypeScript run on every commit and again on the pull request. Where no existing rule catches a mistake, I write one, such as a rule against allocating memory in an animation loop.'
  },
  {
    name: 'Unit tests',
    text: 'Vitest and Jest cover the logic and its edge cases. The tests are written before the code, run before every push and run again in the pipeline.'
  },
  {
    name: 'End to end tests',
    text: 'Playwright and Cypress open the application in a real browser and follow the paths that its users take.'
  },
  {
    name: 'Visual regression',
    text: 'Storybook shows each component on its own and in each of its states, so an unintended change in appearance is noticed before it is merged.'
  },
  {
    name: 'Dependencies',
    text: 'Production packages are audited for known vulnerabilities, and Knip reports code and packages that are no longer used.'
  },
  {
    name: 'Manual review',
    text: 'Every pull request lists the steps to try by hand, the expected result and what has not been tested, next to a screenshot and a recording. I review it before it is merged.'
  },
  {
    name: 'Error monitoring',
    text: 'Sentry links each production error to the release that introduced it, with readable stack traces from the source maps. New errors trigger an alert that opens an issue for the agent to resolve.'
  }
]

export const REACH_TITLE = ['Performance, SEO', 'and accessibility']
export const REACH_LEAD =
  'All three are considered from the start of a project and measured with Lighthouse on every pull request.'
export const REACH_STEPS: WorkStep[] = [
  {
    name: 'Performance',
    text: 'Text and images are prioritised, and 3D content loads afterwards. Images are sized for each screen, and a size budget prevents changes that would make the page too heavy.'
  },
  {
    name: 'SEO',
    text: 'Descriptive metadata and share previews present the page clearly, while structured data and a sitemap help search engines interpret its content.'
  },
  {
    name: 'Accessibility',
    text: 'Diagrams include text descriptions for screen readers, colours follow the system theme, and animations respect the reduced motion setting.'
  }
]

export const SIDE_TITLE = 'Side projects'
export const SIDE_PROJECTS: SideProject[] = [
  {
    name: 'Designo',
    preview: {
      video: '/previews/designo.mp4',
      poster: '/previews/designo.jpg',
      label: 'Recording of this page being edited in Designo by an AI agent'
    },
    text: 'A design tool for people and AI agents, with an integrated MCP server. It can be hosted, or started locally by an agent. This page was designed with it.',
    links: [
      { label: 'View Designo', url: 'https://github.com/cnotv/designo' },
      {
        label: 'Preview this page',
        url: 'https://design.cnotv.xyz/files/?share=_azGJRUaZd0vhKkjTafE-Iz6vMAe1lwjeTJS7yTgyJo',
        opensNewTab: true
      }
    ]
  },
  {
    name: 'Rhythm game',
    preview: {
      video: '/previews/rhythm-game.mp4',
      poster: '/previews/rhythm-game.jpg',
      label: 'Recording of the game played with the Keys, Piano and Bass instruments'
    },
    text: 'A multiplayer game that runs in the browser without registration. It supports any controller, as well as real instruments, connected over MIDI or audio.',
    links: [{ label: 'Play the game', url: 'https://games.cnotv.xyz/games/RhythmGame' }]
  }
]

/** Pixels across which the current bends once, and how many lines cross that height. */
export const FLOW_SCALE = 620
export const FLOW_LINES = 11
/** Pixels over which the lines appear below the hero, so the photo has no hard seam. */
export const FLOW_FADE = 360
/** Style tokens the lines take turns with, all tints of colours in the garden photo. */
export const FLOW_COLORS = [
  '--color-flow-leaf',
  '--color-flow-sky',
  '--color-flow-lawn',
  '--color-flow-stone'
]
export const FLOW_MAX_PIXEL_RATIO = 1.5
/** Share of real time the current moves at: slow enough to notice without pulling the eye. */
export const FLOW_SPEED = 0.2

export const LOGO_MODEL = '/cnotv.glb'
/** The sphere each object fits in and the angle it rests at. */
export const OBJECT_LOOKS: Record<ObjectShape, ObjectLook> = {
  logo: { radius: 0.58, rest: { yaw: 0, pitch: 0 } },
  containers: { radius: 0.5, rest: { yaw: -0.6, pitch: 0.4 } },
  pullRequest: { radius: 0.46, rest: { yaw: -0.45, pitch: 0.12 } },
  beetle: { radius: 0.5, rest: { yaw: 0.35, pitch: -0.55 } },
  lighthouse: { radius: 0.5, rest: { yaw: -0.4, pitch: 0.2 } }
}
export const OBJECT_BRIGHTNESS = { light: 1, dark: 0.86 }
export const OBJECT_MAX_PIXEL_RATIO = 2

export const OBJECT_TURN_RANGE = { yaw: 0.4, pitch: 0.2 }
/** How far an object turns sideways over one screen of scrolling, in radians. */
export const OBJECT_SCROLL_YAW = 1.4
export const OBJECT_SWAY = { yaw: 0.1, speed: 0.5 }
/** How quickly an object catches up with the pointer; higher is snappier. */
export const OBJECT_DAMPING = 3
/** Seconds: a longer pause between frames counts as this much, so nothing jumps. */
export const OBJECT_LONGEST_STEP = 0.1

export const OBJECT_CAMERA = { fieldOfView: 17, near: 0.1, far: 20, distance: 3.2 }
