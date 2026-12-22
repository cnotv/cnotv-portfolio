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

export const CI_TITLE = 'Merged means deployed'
export const CI_LEAD =
  'I work with Kubernetes, Docker and Helm every day. I keep my CI slim and fast, with a deployment, images and videos as proof in every pull request.'
export const CI_STEPS: WorkStep[] = [
  {
    name: 'Checks',
    text: 'GitHub Actions runs every check on the pull request, and Lighthouse scores its performance, SEO and accessibility. The container image is built too, without being pushed, so a broken image fails here rather than at deploy.'
  },
  {
    name: 'Merge',
    text: 'Main only takes changes that are rebased on it and green. Merging is what sends a change on to the server.'
  },
  {
    name: 'Image',
    text: 'The tests run again, then the site is built inside a container image and its source maps go to Sentry. Build secrets are mounted for that one step and never stored in the image.'
  },
  {
    name: 'Deploy',
    text: 'The workflow reaches the server over SSH, pulls the new image and recreates the container, so the page you are reading is served from it. Lighthouse then scores the live page.'
  }
]

export const AI_TITLE = ['An issue goes in,', 'a pull request comes out']
export const AI_LEAD =
  'Every repository runs on agent-base, my own set of rules and skills, so a short request is enough to start.'
export const AI_STEPS: WorkStep[] = [
  {
    name: 'Issue',
    text: 'Every change starts as an issue that says what and why: a request of mine, or a bug Sentry filed.'
  },
  {
    name: 'Claude Code',
    text: 'An issue that mentions @claude, or a request in a session, starts the agent. It reads the repository rules first, then cuts a fresh branch named after the issue.'
  },
  {
    name: 'Tests, then code',
    text: 'The tests that describe the change come first, then the code that makes them pass. Lint rules keep it typed, functional and documented.'
  },
  {
    name: 'Verify',
    text: 'Before calling it done, the agent runs the same checks as CI, measures frame rate and draw calls, and looks at the page in a headless browser.'
  }
]

export const QUALITY_TITLE = 'Five chances to catch a bug'
export const QUALITY_CHECKS: WorkStep[] = [
  { name: 'Linters', text: 'ESLint, Stylelint, Prettier and TypeScript, on every commit' },
  { name: 'Unit tests', text: 'Vitest and Jest' },
  { name: 'End to end tests', text: 'Playwright and Cypress' },
  { name: 'Visual regression', text: 'Storybook' },
  {
    name: 'Sentry',
    text: 'Errors on this page reach Sentry with the release that shipped them, and the source maps turn them back into readable stack traces. A new error trips an alert rule that files a bug issue for Claude.'
  }
]

export const REACH_TITLE = ['Fast to load, easy to find,', 'open to everyone']
export const REACH_LEAD =
  'I build performance, SEO and accessibility in from the start, and Lighthouse scores all three on every pull request.'
export const REACH_STEPS: WorkStep[] = [
  {
    name: 'Performance',
    text: 'Text and photo come first, and the 3D loads after them. Images fit the screen they are shown on, and a size budget stops a pull request that grows too heavy.'
  },
  {
    name: 'SEO',
    text: 'Every page has its own title and description, and links look good when shared. Structured data and a sitemap tell search engines what it is about.'
  },
  {
    name: 'Accessibility',
    text: 'Diagrams are described in words for screen readers, colours follow your light or dark setting, and everything stands still when you ask for less motion.'
  }
]

export const SIDE_TITLE = 'Side projects'
export const SIDE_PROJECTS: SideProject[] = [
  {
    name: 'Designo',
    shape: 'nib',
    text: 'A design tool for people and their agents, with its own MCP server. Host it, or let an agent start it locally. This page was designed in it.',
    linkLabel: 'See Designo',
    url: 'https://github.com/cnotv/designo'
  },
  {
    name: 'Rhythm game',
    shape: 'note',
    text: 'A multiplayer game in the browser, with no sign-up. Play it with any controller, or with a real instrument.',
    linkLabel: 'Play it',
    url: 'https://games.cnotv.xyz/games/RhythmGame'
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

export const LOGO_MODEL = '/cnotv.glb'
/** The sphere each object fits in and the angle it rests at. */
export const OBJECT_LOOKS: Record<ObjectShape, ObjectLook> = {
  logo: { radius: 0.58, rest: { yaw: -0.12, pitch: 0.17 } },
  containers: { radius: 0.5, rest: { yaw: -0.6, pitch: 0.4 } },
  pullRequest: { radius: 0.46, rest: { yaw: -0.45, pitch: 0.12 } },
  beetle: { radius: 0.5, rest: { yaw: 0.35, pitch: -0.55 } },
  lighthouse: { radius: 0.5, rest: { yaw: -0.4, pitch: 0.2 } },
  nib: { radius: 0.46, rest: { yaw: -0.4, pitch: 0.1 } },
  note: { radius: 0.46, rest: { yaw: -0.4, pitch: 0.1 } }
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
