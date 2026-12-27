import type { ObjectLook, PhaseStep, SideProject } from './types'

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
  'I work with Kubernetes, Docker and Helm daily. I keep pipelines slim and fast, and every pull request comes with a preview deployment, screenshots and a recording as evidence. Quality assurance is part of the same pipeline.'
export const CI_LINK = {
  label: 'View the workflows',
  url: 'https://github.com/cnotv/cnotv-portfolio/tree/main/.github/workflows'
}
/** Where the delivery starts. */
export const CI_REQUEST: PhaseStep = {
  name: 'Pull request',
  text: 'Every change arrives as a pull request from a branch of its own, linked to the issue it closes. The pipeline first confirms that the branch is up to date with main, then starts the checks.',
  image: {
    src: '/workflow/pull-request.webp',
    alt: 'A pull request with its branch, its issue and its checks starting'
  }
}
/** The checks of a pull request, which are the quality assurance, played one by one. */
export const CI_CHECKS: PhaseStep[] = [
  {
    name: 'Static analysis',
    text: 'ESLint, Stylelint, Prettier and TypeScript run on every commit and again on the pull request. Where no existing rule catches a mistake, I write one, such as a rule against allocating memory in an animation loop.',
    image: {
      src: '/workflow/static-analysis.webp',
      alt: 'A lint rule marking an allocation inside an animation loop'
    }
  },
  {
    name: 'Unit tests',
    text: 'Vitest and Jest cover the logic and its edge cases. The tests are written before the code, run before every push and run again in the pipeline.',
    image: {
      src: '/workflow/unit-tests.webp',
      alt: 'The unit tests of this page passing in a terminal'
    }
  },
  {
    name: 'End to end tests',
    text: 'Playwright and Cypress open the application in a real browser and follow the paths that its users take.',
    image: {
      src: '/workflow/end-to-end-tests.webp',
      alt: 'A test moving the pointer over this page to a link'
    }
  },
  {
    name: 'Visual regression',
    text: 'Storybook shows each component on its own and in each of its states, so an unintended change in appearance is noticed before it is merged.',
    image: {
      src: '/workflow/visual-regression.webp',
      alt: 'A button before and after a change, with the difference marked'
    }
  },
  {
    name: 'Dependencies',
    text: 'Production packages are audited for known vulnerabilities, and Knip reports code and packages that are no longer used.',
    image: {
      src: '/workflow/dependencies.webp',
      alt: 'The packages of this page and the commands that check them'
    }
  },
  {
    name: 'Lighthouse',
    text: 'Lighthouse scores performance, accessibility, best practices and SEO on every pull request.',
    image: {
      src: '/workflow/lighthouse.webp',
      alt: 'Four gauges for performance, accessibility, best practices and SEO'
    }
  },
  {
    name: 'Container image',
    text: 'The container image is built without being published, so that build failures surface before deployment.',
    image: {
      src: '/workflow/container-image.webp',
      alt: 'The Dockerfile that builds this page and serves it with Caddy'
    }
  },
  {
    name: 'Preview',
    text: 'Every pull request comes with a preview deployment, a screenshot, a recording and the steps to try by hand. I review it before it is merged.',
    image: {
      src: '/workflow/preview.webp',
      alt: 'A preview of this page on a desktop and on a phone'
    }
  }
]
/** What happens to a pull request that passed them. */
export const CI_STAGES: PhaseStep[] = [
  {
    name: 'Merge',
    text: 'The main branch accepts only changes that are up to date and have passed every check. Each merge triggers a deployment.',
    image: {
      src: '/workflow/merge.webp',
      alt: 'A pull request with every check passed, merged into main'
    }
  },
  {
    name: 'Image',
    text: 'The tests run again before the site is built into a container image and its source maps are uploaded to Sentry. Build secrets are mounted for that step only and never stored in the image.',
    image: { src: '/workflow/image.webp', alt: 'The steps that build and push the container image' }
  },
  {
    name: 'Deploy',
    text: 'The workflow connects to the server over SSH, pulls the new image and recreates the container. Lighthouse then audits the live page.',
    image: {
      src: '/workflow/deploy.webp',
      alt: 'The commands that put the new image on the server'
    }
  },
  {
    name: 'Monitoring',
    text: 'Sentry links each production error to the release that introduced it, with readable stack traces from the source maps. New errors trigger an alert that opens an issue for the agent to resolve.',
    image: {
      src: '/workflow/error-monitoring.webp',
      alt: 'An example error with its stack trace, its release and its alert'
    }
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
export const AI_STEPS: PhaseStep[] = [
  {
    name: 'Request',
    text: 'Work starts with a feature request in the chat, or with a Sentry report of an error in production.',
    image: {
      src: '/workflow/request.webp',
      alt: 'A chat request, its answer and a report from Sentry'
    }
  },
  {
    name: 'Start',
    text: 'The request is sorted into a workflow. If anything is unclear, the agent asks before going on.',
    image: { src: '/workflow/start.webp', alt: 'The kinds of workflow a request is sorted into' }
  },
  {
    name: 'Issue',
    text: 'The issue records what and why, and a dedicated branch is created from main.',
    image: { src: '/workflow/issue.webp', alt: 'An issue with its goal and its branch' }
  },
  {
    name: 'Design',
    text: 'Interface changes are drawn in Designo first, in light and dark, before any code is written.',
    image: { src: '/workflow/design.webp', alt: 'This page being drawn in Designo' }
  },
  {
    name: 'Build',
    text: 'Tests are written first and seen to fail, then the smallest code that passes them. Lint rules enforce typed, functional and documented code.',
    image: { src: '/workflow/build.webp', alt: 'A test of this page, written before its code' }
  },
  {
    name: 'Draft PR',
    text: 'A draft pull request opens at the first commit and records the decisions.',
    image: { src: '/workflow/draft-pr.webp', alt: 'A draft pull request with its sections' }
  },
  {
    name: 'Check',
    text: 'The agent runs the app, looks at screenshots and runs the same checks as CI. Failures are fixed at the root cause.',
    image: { src: '/workflow/check.webp', alt: 'The checks the agent runs before it hands over' }
  },
  {
    name: 'Ready',
    text: 'A screenshot, a recording and a manual test are added, and the pull request is marked ready for my review.',
    image: {
      src: '/workflow/ready.webp',
      alt: 'The evidence on a pull request that is ready for review'
    }
  },
  {
    name: 'Merge',
    text: 'I read the change, repeat the manual test on the preview and merge it myself. The merge closes the issue and starts the delivery.',
    image: {
      src: '/workflow/reviewed.webp',
      alt: 'A merged pull request that a person has reviewed and tried'
    }
  }
]

/** Reading time of an explanation: a moment to notice it, then its words at a brisk pace. */
export const STEP_SETTLE_SECONDS = 1.6
export const STEP_WORDS_PER_SECOND = 5
/** The steps play while they cross the middle half of the screen, as an observer's root margin. */
export const STEP_PLAY_AREA = '-25% 0px'
/** Scrolling down this many pixels plays one second of the steps on top of the usual pace. */
export const STEP_SCROLL_PIXELS = 25
/** Scrolling counts once the workflow's top is this near the screen's, as a share of its height. */
export const STEP_SCROLL_ARRIVAL = 0.1
/** The most seconds that scrolling can save up, so a long fling does not skip a whole workflow. */
export const STEP_SCROLL_LONGEST = 15
/** How many times faster than usual the steps can play. */
export const STEP_SCROLL_TOP_SPEED = 5
/** How soon the speed eases off as the saved-up seconds run out; higher is later and more abrupt. */
export const STEP_SCROLL_EASE = 2

export const REACH_TITLE = ['Performance, SEO', 'and accessibility']
export const REACH_LEAD =
  'All three are considered from the start of a project and measured with Lighthouse on every pull request.'
export const REACH_STEPS: PhaseStep[] = [
  {
    name: 'Performance',
    text: 'Images are sized for each screen, and a size budget prevents changes that would make the page too heavy.',
    image: {
      src: '/reach/performance.webp',
      alt: 'The photo at the top of this page in three sizes, for a phone, a laptop and a large screen'
    }
  },
  {
    name: 'SEO',
    text: 'Descriptive metadata and share previews present the page clearly, while structured data and a sitemap help search engines interpret its content.',
    image: {
      src: '/reach/seo.webp',
      alt: 'The preview that appears when a link to this page is shared'
    }
  },
  {
    name: 'Accessibility',
    text: 'Diagrams include text descriptions for screen readers, colours follow the system theme, and animations respect the reduced motion setting.',
    image: {
      src: '/reach/accessibility.webp',
      alt: 'Settings for a screen reader, a dark theme and reduced motion, all switched on'
    }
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
/** The sphere the object fits in and the angle it rests at. */
export const OBJECT_LOOK: ObjectLook = {
  radius: 0.58,
  rest: { yaw: 0, pitch: 0 },
  shade: 0.1,
  footShadow: 0.5
}
export const OBJECT_BRIGHTNESS = { light: 1, dark: 0.86 }
export const OBJECT_MAX_PIXEL_RATIO = 2

export const OBJECT_TURN_RANGE = { yaw: 0.4, pitch: 0.2 }
export const OBJECT_SWAY = { yaw: 0.1, speed: 0.5 }
/** How quickly an object catches up with the pointer; higher is snappier. */
export const OBJECT_DAMPING = 3
/** Seconds: a longer pause between frames counts as this much, so nothing jumps. */
export const OBJECT_LONGEST_STEP = 0.1

export const OBJECT_CAMERA = { fieldOfView: 17, near: 0.1, far: 20, distance: 3.2 }

/** How long one image takes to bend into the next. */
export const BEND_SECONDS = 1.3
/** Room around the image for the bent sheet, as a share of the image's size on every side. */
export const BEND_MARGIN = 0.15
/** How far red and blue trail apart half way, as a share of the image's width. */
export const BEND_COLOR_SPLIT = 0.012
export const BEND_CAMERA = { fieldOfView: 30, near: 0.1, far: 20 }
