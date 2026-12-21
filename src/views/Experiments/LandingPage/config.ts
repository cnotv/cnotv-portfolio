import type { SkillArea, HeroLook, PipeLane, PipeLaneId, PipeStation } from './types'

/** Seconds each phase of the wake up and jump lasts, in order. */
export const INTRO_TIMING = {
  wake: 0.9,
  anticipation: 0.35,
  air: 0.65,
  settle: 0.9
}

export const EYE_OPEN_DURATION = 0.3
export const BLINK_START = 0.5
export const BLINK_DURATION = 0.2

export const ANTICIPATION_LEAN = 0.12
export const AIR_LEAN = 0.22
export const ARC_HEIGHT = 3
export const SETTLE_ROCK = 0.15
export const SETTLE_FREQUENCY = 14
export const SETTLE_DAMPING = 5

/** Session storage key set once the intro has played, so it does not replay in the session. */
export const INTRO_SEEN_KEY = 'landing-intro-seen'

/** Seconds after the scene is ready before the logo wakes up on its own. */
export const AUTO_WAKE_DELAY = 0.5

/** Radians the sleeping logo is turned towards the room, its back against the wall. */
export const SLEEP_YAW = (35 * Math.PI) / 180

export const LOGO_ON_LETTERS_GAP = 0.6

export const CORNER_MARGIN = 0.6
export const WALL_GAP = 0.05
export const EYE_FRONT_OFFSET = 0.003
/** Lids overlap the hole's rim so no sliver of it shows when closed. */
export const EYELID_OVERLAP = 1.12
export const EYE_PROBE_STEPS = 24
// A lid scaled to exactly zero has no inverse matrix, which breaks raycasting the logo.
export const EYELID_MIN_SCALE = 0.001
export const EYE_SEGMENTS = 32

/** The logo's white eyes in logobw.svg coordinates, and the body's extent they sit in. */
export const SVG_BODY_BOUNDS = { minX: 13.4, maxX: 363.6, minY: 84.4, maxY: 279.2 }
export const SVG_EYES = [
  { x: 130.5, y: 225.5, radius: 20 },
  { x: 240.5, y: 225.5, radius: 20 }
]

export const ROOM_SIZE = 80
export const ROOM_ROUGHNESS = 0.9
export const ROOM_COLLIDER_DEPTH = 1

export const SLEEP_AMBIENT_INTENSITY = 0.06
export const SLEEP_DIRECTIONAL_INTENSITY = 0
/** How much of the hero's light is gone once the page has scrolled past it. */
export const HERO_SCROLL_DIMMING = 0.85
/**
 * Navy cardstock: the paper's texture, how many times it repeats per scene unit, how strongly its
 * fibres raise the surface, and the side the emboss lights.
 */
export const PAPER_TEXTURE_SIZE = 256
export const PAPER_WORLD_DENSITY = 0.25
export const PAPER_TONE_RANGE = [196, 255] as const
export const PAPER_FIBRE_COUNT = 420
export const PAPER_BUMP_SCALE = 0.8
export const EMBOSS_LIGHT_DIRECTION = [-0.6, 0.8] as const

/** The rim: a cool glow on faces turned side-on to the camera, and how tightly it hugs the edges. */
export const RIM_LIGHT_COLOR = 0x9fb8ff
export const RIM_LIGHT_POWER = 3

/**
 * Every finish tried for the hero, picked from the Config panel or with ?look= in the address.
 * The original lighting, the first pass with a rim, navy cardstock with an embossed logo, a light
 * letterpress card with the logo in ink, dark satin chrome with a faint, blurred reflection of the
 * skills city, and polished chrome mirroring it clearly.
 */
export const HERO_LOOKS: Record<string, HeroLook> = {
  original: {
    label: 'Original',
    wallColor: 0x1d2738,
    floorColor: 0x2a3547,
    logoColor: 0x1d2738,
    logoRoughness: 0.9,
    logoMetalness: 0,
    paper: false,
    embossStrength: 0,
    rimStrength: 0,
    ambientIntensity: 0.8,
    key: { color: 0xffffff, intensity: 1.2, position: [5, 3, 5] },
    spot: {
      color: 0xc9d8ff,
      intensity: 500,
      side: 11,
      height: 4,
      forward: 4,
      angle: 0.6,
      penumbra: 0.8
    },
    shadowRadius: 1,
    ink: false,
    reflection: 0,
    reflectionBlur: 0
  },
  rim: {
    label: 'Rim light',
    wallColor: 0x1d2738,
    floorColor: 0x2a3547,
    logoColor: 0x27334c,
    logoRoughness: 0.7,
    logoMetalness: 0,
    paper: false,
    embossStrength: 0,
    rimStrength: 0.22,
    ambientIntensity: 0.8,
    key: { color: 0xffffff, intensity: 0.9, position: [3, 5, 10] },
    spot: {
      color: 0xc9d8ff,
      intensity: 500,
      side: 5,
      height: 10,
      forward: 7,
      angle: 0.36,
      penumbra: 0.75
    },
    shadowRadius: 6,
    ink: false,
    reflection: 0,
    reflectionBlur: 0
  },
  cardstock: {
    label: 'Navy cardstock',
    wallColor: 0x1d2738,
    floorColor: 0x2a3547,
    logoColor: 0x243049,
    logoRoughness: 0.95,
    logoMetalness: 0,
    paper: true,
    embossStrength: 0.9,
    rimStrength: 0,
    ambientIntensity: 0.95,
    key: { color: 0xffffff, intensity: 0.9, position: [-4, 6, 10] },
    spot: {
      color: 0xc9d8ff,
      intensity: 380,
      side: 5,
      height: 10,
      forward: 7,
      angle: 0.36,
      penumbra: 1
    },
    shadowRadius: 10,
    ink: false,
    reflection: 0,
    reflectionBlur: 0
  },
  spotlitCardstock: {
    label: 'Spotlit cardstock',
    wallColor: 0x1d2738,
    floorColor: 0x2a3547,
    logoColor: 0x243049,
    logoRoughness: 0.95,
    logoMetalness: 0,
    paper: true,
    embossStrength: 0.9,
    rimStrength: 0,
    ambientIntensity: 0.6,
    key: { color: 0xffffff, intensity: 0, position: [-4, 6, 10] },
    spot: {
      color: 0xc9d8ff,
      intensity: 200,
      side: 5,
      height: 10,
      forward: 7,
      angle: 0.77,
      penumbra: 0.75
    },
    shadowRadius: 10,
    ink: false,
    reflection: 0,
    reflectionBlur: 0
  },
  letterpress: {
    label: 'Letterpress',
    wallColor: 0xf6f0e4,
    floorColor: 0xeee5d4,
    logoColor: 0x26324d,
    logoRoughness: 0.9,
    logoMetalness: 0,
    paper: true,
    embossStrength: 0.5,
    rimStrength: 0,
    ambientIntensity: 1.25,
    key: { color: 0xfff0dc, intensity: 1.4, position: [-4, 6, 10] },
    spot: {
      color: 0xfff4e6,
      intensity: 260,
      side: 5,
      height: 10,
      forward: 7,
      angle: 0.36,
      penumbra: 1
    },
    shadowRadius: 10,
    ink: true,
    reflection: 0,
    reflectionBlur: 0
  },
  chrome: {
    label: 'Chrome',
    wallColor: 0x10151f,
    floorColor: 0x1a2030,
    logoColor: 0x252b3d,
    logoRoughness: 0.55,
    logoMetalness: 1,
    paper: false,
    embossStrength: 0,
    rimStrength: 0,
    ambientIntensity: 0.6,
    key: { color: 0xffffff, intensity: 0.8, position: [-4, 6, 10] },
    spot: {
      color: 0xc9d8ff,
      intensity: 380,
      side: 5,
      height: 10,
      forward: 7,
      angle: 0.36,
      penumbra: 1
    },
    shadowRadius: 8,
    ink: false,
    reflection: 0.02,
    reflectionBlur: 0.5
  },
  polishedChrome: {
    label: 'Polished chrome',
    wallColor: 0x10151f,
    floorColor: 0x1a2030,
    logoColor: 0x13161e,
    logoRoughness: 0,
    logoMetalness: 1,
    paper: false,
    embossStrength: 0,
    rimStrength: 0,
    ambientIntensity: 0.6,
    key: { color: 0xffffff, intensity: 0.8, position: [-4, 6, 10] },
    spot: {
      color: 0xc9d8ff,
      intensity: 380,
      side: 5,
      height: 10,
      forward: 7,
      angle: 0.36,
      penumbra: 1
    },
    shadowRadius: 8,
    ink: false,
    reflection: 0.25,
    reflectionBlur: 0.36
  }
}
export const DEFAULT_HERO_LOOK = 'spotlitCardstock'
/** Seconds a switch from one look to the next takes to blend. */
export const HERO_LOOK_TRANSITION_SECONDS = 1.5
/**
 * How far the logo or a letter must be from its place, in scene units, or turned from it, in
 * radians, for its return to count as coming back from a knock.
 */
export const HERO_MOVED_DISTANCE = 0.05
export const HERO_MOVED_ANGLE = 0.05
/** A short loop of the skills city, played forward then back, that the chrome look mirrors. */
export const REFLECTION_VIDEO = 'hero/skills-city-reflection.mp4'
/**
 * How the mirror finish lays the video across the logo: the scene units the footage spans, and how
 * far a face's tilt shifts what it reflects, so bevels and sides show a different part of it.
 */
export const REFLECTION_SPAN = 14
export const REFLECTION_TILT = 0.25
/** How many halvings of the footage's resolution the strongest reflection blur reaches. */
export const REFLECTION_BLUR_LEVELS = 6
/** The reflection sways slowly side to side: how far, as a share of the footage, and how fast. */
export const REFLECTION_SWAY = 0.08
export const REFLECTION_SWAY_SPEED = 0.25

export const OWNER_NAME = 'Giuseppe Leo'
export const OWNER_PROFESSION = 'Senior Frontend Developer'
export const OWNER_SUMMARY = '15+ years building, from startup to enterprise.'
export const OWNER_PROFILES = [
  { label: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/in/leogiuseppe/' },
  { label: 'GitHub', icon: 'github', url: 'https://github.com/cnotv' }
]
/** The other cnotv sites. */
export const SITE_LINKS = [
  { label: 'Games', url: 'https://games.cnotv.xyz' },
  { label: 'Strudel', url: 'https://strudel.cnotv.xyz' },
  { label: 'Lab', url: 'https://lab.cnotv.xyz' }
]

/** Each employer's LinkedIn page, linked from the drawers. */
export const COMPANY_PAGES: Record<string, string> = {
  SUSE: 'https://www.linkedin.com/company/suse/',
  Retresco: 'https://www.linkedin.com/company/retresco/',
  'firma.de': 'https://www.linkedin.com/company/firma-de/'
}

/**
 * Areas of work, each with its district in the skills city model, and what its drawer tells a
 * recruiter: the tools and practices, and highlights from real roles, results first.
 */
export const SKILL_AREAS: SkillArea[] = [
  {
    district: 'district-frontend',
    title: 'Frontend development',
    line: 'Interfaces, design systems and real-time 3D in the browser.',
    tools: [
      'Vue 3',
      'Vue 2',
      'TypeScript',
      'Three.js',
      'Pinia',
      'Vite',
      'Vitest',
      'Cypress',
      'KSS',
      'WordPress'
    ],
    highlights: [
      {
        company: 'SUSE',
        period: 'since 2022',
        points: [
          'Builds the Rancher dashboard, the open source interface for cloud orchestration.',
          'Planned and led a one-year migration from Vue 2 to Vue 3 across several repositories, with a script that migrates internal and external plugins.'
        ]
      },
      {
        company: 'Retresco',
        period: '2018 to 2022',
        points: [
          'Built several stateful single-page apps from the ground up, used by top nationwide publishers and enterprises.'
        ]
      },
      {
        company: 'firma.de',
        period: '2017 to 2018',
        points: ['Built the UI framework, the KSS style guide and the WordPress theme.']
      }
    ],
    quote: {
      text: 'His work has always been the highest standard when it comes to documentation, testing and architectural decisions.',
      author: 'Ling Vu',
      url: 'https://www.linkedin.com/in/leogiuseppe/details/recommendations/'
    }
  },
  {
    district: 'district-ci',
    title: 'CI automation',
    line: 'Pipelines that test, build and ship every change.',
    tools: ['GitHub Actions', 'GitLab CI', 'Nexus', 'Cypress', 'Protractor'],
    highlights: [
      {
        company: 'SUSE',
        period: 'since 2022',
        points: [
          'Cut the end-to-end test pipeline from 2 hours to 5 minutes, 95% faster, by running it in parallel.',
          'Set up GitHub Actions for unit and end-to-end tests, linting, coverage, documentation and the style guide.'
        ]
      },
      {
        company: 'Retresco',
        period: '2018 to 2022',
        points: [
          'Published internal libraries to private Nexus repositories through GitLab CI.',
          'Migrated the end-to-end test suite from Protractor to Cypress.'
        ]
      }
    ]
  },
  {
    district: 'district-ai',
    title: 'AI automations',
    line: 'Agents and workflows that take over the repetitive work.',
    tools: ['GitHub Actions', 'AI coding agents'],
    highlights: [
      {
        company: 'SUSE',
        period: 'since 2022',
        points: [
          'Introduced agentic GitHub workflows that automate work on issues and pull requests.'
        ]
      }
    ]
  },
  {
    district: 'district-ux',
    title: 'UX',
    line: 'Flows shaped around how people actually use them.',
    tools: ['Style guides', 'UI frameworks', 'KSS'],
    highlights: [
      {
        company: 'Retresco',
        period: '2018 to 2022',
        points: ['Planned the UX decisions of new projects, alongside their architecture.']
      },
      {
        company: 'firma.de',
        period: '2017 to 2018',
        points: ['Created the style guide and UI framework of a legal e-commerce platform.']
      }
    ]
  },
  {
    district: 'district-k8s',
    title: 'Kubernetes',
    line: 'Running and scaling services on K8S clusters.',
    tools: ['Kubernetes', 'Rancher'],
    highlights: [
      {
        company: 'SUSE',
        period: 'since 2022',
        points: [
          'Works with Kubernetes daily, bringing features and support for newer Kubernetes versions to the Rancher dashboard.',
          'Coordinated releases across several teams of the Rancher ecosystem.'
        ]
      }
    ]
  },
  {
    district: 'district-nlg',
    title: 'NLG and NLU',
    line: 'Language understanding and generation on self-hosted and trained models.',
    tools: ['Keycloak', 'JWT', 'Sentry'],
    highlights: [
      {
        company: 'Retresco',
        period: '2018 to 2022',
        points: [
          'Built from the ground up several apps for natural language processing and generation, used by top nationwide publishers and enterprises.',
          'Delivered what enterprise clients such as banks required: Keycloak user roles, JWT authentication, Sentry monitoring and Internet Explorer 11 support.'
        ]
      }
    ]
  },
  {
    district: 'district-mentoring',
    title: 'Mentoring',
    line: 'Growing developers and teams through reviews, guidelines and regular sessions.',
    tools: ['Code reviews', 'Coding guidelines', 'Regular sessions', 'Technical interviews'],
    highlights: [
      {
        company: 'SUSE',
        period: 'since 2022',
        points: [
          'Mentors a team of 15 developers through code reviews, guidelines and bi-weekly sessions.'
        ]
      },
      {
        company: 'Retresco',
        period: '2018 to 2022',
        points: [
          'Mentored frontend and full stack developers across 4 teams and the frontend guild.',
          'Defined the code guidelines and the interview process for frontend positions.'
        ]
      }
    ]
  },
  {
    district: 'district-architecture',
    title: 'Architecture',
    line: 'Planning architecture and paying down tech debt across projects and teams.',
    tools: ['Migration planning', 'Project templates', 'Nexus'],
    highlights: [
      {
        company: 'SUSE',
        period: 'since 2022',
        points: [
          'Planned the move of several repositories and their plugins from Vue 2 to Vue 3, delivered over one year.'
        ]
      },
      {
        company: 'Retresco',
        period: '2018 to 2022',
        points: [
          'Planned the architecture of new projects.',
          'Created project templates, distributed through a private Nexus repository and generated from the command line.'
        ]
      }
    ]
  }
]

/** Sectors whose organisations use the products, each with its avatar in the avatars model. */
export const PRODUCT_SECTORS = [
  { avatar: 'bank', title: 'Banks' },
  { avatar: 'telco', title: 'Telco' },
  { avatar: 'publisher', title: 'Publishers' },
  { avatar: 'governance', title: 'Governance' },
  { avatar: 'defense', title: 'Defense' },
  { avatar: 'public', title: 'Public institutions' }
]

export const MARKET_AVATARS_MODEL = 'market-avatars.glb'
/** How far past its bounding sphere each avatar's camera frames it. */
export const AVATAR_FRAME_PADDING = 1.05

/** How far above the market section the traces to the sectors start: the island's southern tip. */
export const SECTOR_TRACE_ORIGIN_RISE = 104
/** How far short of a sector's avatar its arrow stops, in pixels. */
export const SECTOR_ARROW_GAP = 6

/** The contour map behind the city and market: page colour, line and glow, all muted blues. */
export const BACKDROP_BASE_COLOR = 0x141a24
export const BACKDROP_LINE_COLOR = 0x26314a
export const BACKDROP_GLOW_COLOR = 0x171e2c
/** How many page pixels one unit of the noise field spans, and how many contour levels it has. */
export const BACKDROP_SCALE = 520
export const BACKDROP_LEVELS = 16
/** The backdrop's dot grid, in page pixels: the gap between dot centres and a dot's radius. */
export const BACKDROP_DOT_SPACING = 8
export const BACKDROP_DOT_RADIUS = 1
export const BACKDROP_MAX_PIXEL_RATIO = 1.5

export const SKILLS_CITY_MODEL = 'skills-city.glb'
/** Direction the isometric camera looks at the city from, matching the Blender preview. */
export const CITY_VIEW_DIRECTION = [14, 18, 20] as const
export const CITY_CAMERA_DISTANCE = 60
export const CITY_CAMERA_NEAR = 0.1
export const CITY_FRAME_PADDING = 1.04
export const CITY_SKY_COLOR = 0xc9d8ff
export const CITY_GROUND_COLOR = 0x1d2738
export const CITY_AMBIENT_INTENSITY = 2.2
export const CITY_KEY_COLOR = 0xe6eeff
export const CITY_KEY_INTENSITY = 2.4
export const CITY_KEY_POSITION = [18, 14, 6] as const
export const CITY_SHADOW_EXTENT = 14
export const CITY_SHADOW_MAP_SIZE = 2048
export const DISTRICT_LIFT = 0.6
export const DISTRICT_LIFT_EASE = 0.2
export const DISTRICT_LIFT_SETTLED = 0.002
export const CITY_MAX_PIXEL_RATIO = 2

/** The workflows, painted like colour-coded plumbing. */
export const PIPE_LANES: PipeLane[] = [
  { id: 'site', title: 'Site', color: 0xf2dca8 },
  { id: 'ai', title: 'AI', color: 0xc3b4e6 },
  { id: 'ci', title: 'CI', color: 0xa9d8c3 },
  { id: 'debug', title: 'Debug', color: 0xe6aebd }
]
/** The thin pipe that brings errors from the live site back to the AI side. */
export const PIPE_RETURN_LANE: PipeLaneId = 'debug'
/** The pipe out of the wall under the hero, the live site, that feeds the pull request. */
export const PIPE_SITE_LANE: PipeLaneId = 'site'

/**
 * Every station in the order the flow reaches it: Sentry on its own at the bottom, up the AI side
 * from the issue it files to the pull request on top, then down the CI side to the deploy, which
 * runs back into the wall to the live site. Nothing here names a host, an account or a secret.
 */
export const PIPE_STATIONS: PipeStation[] = [
  {
    id: 'sentry',
    lane: 'debug',
    side: 'bottom',
    fixture: 'gauge',
    title: 'Sentry',
    text: 'Errors on this page reach Sentry with the release that shipped them, and the source maps turn them back into readable stack traces. A new error trips an alert rule that files a bug issue for Claude.',
    diagram: [['error'], ['source map'], ['stack trace'], ['bug issue']]
  },
  {
    id: 'issue',
    lane: 'ai',
    side: 'left',
    fixture: 'tank',
    title: 'Issue',
    text: 'Every change starts as an issue that says what and why: a request of mine, or a bug Sentry filed.'
  },
  {
    id: 'claude-code',
    lane: 'ai',
    side: 'left',
    fixture: 'pump',
    title: 'Claude Code',
    text: 'An issue that mentions @claude, or a request in a session, starts the agent. It reads the repository rules first, then cuts a fresh branch named after the issue.',
    diagram: [['issue', 'request'], ['AGENTS.md', 'scoped rules', 'skills'], ['branch']]
  },
  {
    id: 'code',
    lane: 'ai',
    side: 'left',
    fixture: 'valve',
    title: 'Tests, then code',
    text: 'The tests that describe the change come first, then the code that makes them pass. Lint rules keep it typed, functional and documented.'
  },
  {
    id: 'verify',
    lane: 'ai',
    side: 'left',
    fixture: 'gauge',
    title: 'Verify',
    text: 'Before calling it done, the agent runs the same checks as CI, measures frame rate and draw calls, and looks at the page in a headless browser.',
    diagram: [['lint', 'unit tests', 'build'], ['performance'], ['screenshot', 'GIF']]
  },
  {
    id: 'pull-request',
    lane: 'ci',
    side: 'top',
    fixture: 'tank',
    title: 'Pull request',
    text: 'Opened as a draft at the first commit, with a screenshot, a GIF and a manual test. It is marked ready once every check is green, and a person reviews and merges it.'
  },
  {
    id: 'checks',
    lane: 'ci',
    side: 'right',
    fixture: 'gauge',
    title: 'Checks',
    text: 'GitHub Actions runs every check on the pull request. The container image is built too, without being pushed, so a broken image fails here rather than at deploy.',
    diagram: [
      ['up to date with main'],
      ['lint', 'format', 'unit tests', 'build'],
      ['Lighthouse', 'bundle size']
    ]
  },
  {
    id: 'merge',
    lane: 'ci',
    side: 'right',
    fixture: 'valve',
    title: 'Merge',
    text: 'Main only takes changes that are rebased on it and green. Merging is what sends a change on to the server.'
  },
  {
    id: 'image',
    lane: 'ci',
    side: 'right',
    fixture: 'tank',
    title: 'Image',
    text: 'The tests run again, then the site is built inside a container image and its source maps go to Sentry. Build secrets are mounted for that one step and never stored in the image.',
    diagram: [
      ['tests'],
      ['site build', 'source maps'],
      ['web server image'],
      ['container registry']
    ]
  },
  {
    id: 'deploy',
    lane: 'ci',
    side: 'right',
    fixture: 'pump',
    title: 'Deploy',
    text: 'The workflow reaches the server over SSH, pulls the new image and recreates the container, so the page you are reading is served from it. Lighthouse then scores the live page.',
    diagram: [['SSH'], ['pull image'], ['recreate container'], ['live page']]
  }
]

/** The section's anchor, which the hero's scroll arrow leads to. */
export const PIPES_ID = 'pipes'
/** The section's name and what it shows, for screen readers and search. */
export const PIPE_TITLE = 'How this page is made'
export const PIPE_SUMMARY =
  'From this page, Claude Code writes each change up the AI side into a pull request, CI checks it and ships it down the other side back to the server, and Sentry sends what breaks back to Claude.'

/**
 * How many CSS pixels a scene unit covers, so pipes keep their thickness at any page width, and
 * fewer on a narrow page, where the gutters the pipes run in are narrower too.
 */
export const PIPE_PIXELS_PER_UNIT = 24
export const PIPE_NARROW_PIXELS_PER_UNIT = 18
/** The same width as the stylesheet's narrow layout, where the explanations stack in one column. */
export const PIPE_NARROW_QUERY = '(width <= 640px)'

/** The longest side of the drawing buffer, in device pixels; phones refuse anything larger. */
export const PIPE_MAX_CANVAS_SIZE = 4096
/** Pipe sizes, in scene units: the main pipes, the thin return pipe and the bend of every elbow. */
export const PIPE_RADIUS = 0.32
export const PIPE_RETURN_RADIUS = 0.2
export const PIPE_ELBOW_RADIUS = 0.9
/** Flanges are this much wider than the pipe they join. */
export const PIPE_FLANGE_SCALE = 1.45
export const PIPE_FLANGE_THICKNESS = 0.14
/** How far either side of a station its fixture reaches along the pipe, where its flanges are. */
export const PIPE_FIXTURE_REACH = 1.5
/**
 * Clear wall, in scene units: between the top pipe and the pull request's sign, under the
 * Sentry explanation for the bottom pipe, and from the top of the section to where the pipe from
 * the hero comes out of the wall.
 */
export const PIPE_TOP_CLEARANCE = 2.5
export const PIPE_BOTTOM_CLEARANCE = 2.5
export const PIPE_PORT_INSET = 1.5
export const PIPE_RADIAL_SEGMENTS = 20
export const PIPE_ROUND_SEGMENTS = 24
export const PIPE_ELBOW_SEGMENTS = 12

/**
 * The glass window in the middle of each run where the liquid shows: how far it keeps from the
 * fittings at either end, the shortest and longest it may be, how much of the pipe the liquid
 * fills across, and how fast it flows, in scene units a second.
 */
export const PIPE_WINDOW_MARGIN = 1.2
export const PIPE_WINDOW_MIN_LENGTH = 1.5
export const PIPE_WINDOW_MAX_LENGTH = 12
export const PIPE_LIQUID_SCALE = 0.72
export const PIPE_LIQUID_SPEED = 12
/** Pale glass, so an empty window still reads as a tube against the dark page. */
export const PIPE_GLASS_COLOR = 0xe8eef6
export const PIPE_GLASS_OPACITY = 0.3

/**
 * Brushed steel pipes and fittings that pick up the room around them, matte cream fixtures, and
 * the workflow's colour on each fixture's metal trim and in the liquid.
 */
export const PIPE_STEEL_COLOR = 0xc4cbd6
export const PIPE_METALNESS = 0.75
export const PIPE_METAL_ROUGHNESS = 0.32
export const PIPE_ENVIRONMENT_INTENSITY = 0.7
export const PIPE_FIXTURE_COLOR = 0xeee5d4
export const PIPE_FITTING_COLOR = 0x7d8aa6
export const PIPE_NEEDLE_COLOR = 0x26324d
export const PIPE_ALARM_COLOR = 0xd98c9c
export const PIPE_ROUGHNESS = 0.6
/** The wall the pipes hang on: how far behind them it is, and how dark their shadows fall on it. */
export const PIPE_WALL_DEPTH = 0.9
export const PIPE_SHADOW_OPACITY = 0.3
/** The key light comes from the top left, in front of the wall. */
export const PIPE_LIGHT_DIRECTION = [-0.5, 0.8, 1] as const
export const PIPE_CAMERA_DISTANCE = 30

/**
 * The metal sign over each explanation with the step's name stamped in it, in scene units: its
 * height, how far it stands off the wall, the space between it and the explanation, the margin
 * round the name, how tall the letters are, and the rivets in its corners.
 */
export const PIPE_SIGN_HEIGHT = 1.8
export const PIPE_SIGN_DEPTH = 0.12
export const PIPE_SIGN_GAP = 0.8
export const PIPE_SIGN_PADDING = 0.9
export const PIPE_SIGN_LETTER_HEIGHT = 0.75
export const PIPE_SIGN_LETTER_SPACING = '0.18em'
export const PIPE_SIGN_RIVET_RADIUS = 0.08
export const PIPE_SIGN_RIVET_INSET = 0.3
/** Texture pixels per scene unit, sharp on a screen of two device pixels per CSS pixel. */
export const PIPE_SIGN_TEXTURE_DENSITY = 64
/** Brushed steel, lighter at the top, with the name stamped in ink and lit along its lower edge. */
export const PIPE_SIGN_COLOR = 0xc9ced8
export const PIPE_SIGN_SHADE = 0xa9b0be
export const PIPE_SIGN_INK = 0x26324d
export const PIPE_SIGN_HIGHLIGHT = 0xf4f6fa

/**
 * How a station's moving part runs once the liquid reaches it, in radians and seconds, then
 * stops: a handwheel opens, a pump spins down, a gauge's needle rises to its reading.
 */
export const PIPE_MOVE_DURATION = 1.6
export const PIPE_WHEEL_TURN = 4.7
export const PIPE_FAN_TURNS = 3
/** A needle's angle from straight up, positive to the left: it rises clockwise from zero. */
export const PIPE_NEEDLE_REST = 2.2
export const PIPE_NEEDLE_READING = -0.4
/** The red at the high end of a gauge's dial, down on the right, in needle angles. */
export const PIPE_GAUGE_ALARM_START = -2.3
export const PIPE_GAUGE_ALARM_LENGTH = 0.8
/** Each fixture's parts in scene units, built round a pipe running up through it, facing the visitor. */
export const PIPE_FIXTURE_SHAPES = {
  tank: { radius: 1, length: 1.6, domeDepth: 0.5, bandHeight: 0.16, bandLevels: [-0.5, 0.5] },
  valve: {
    bodyRadius: 0.6,
    bonnetRadius: 0.22,
    bonnetLength: 0.55,
    wheelRadius: 0.7,
    wheelTube: 0.08,
    spokeWidth: 0.08
  },
  pump: {
    housingRadius: 0.95,
    housingDepth: 0.8,
    coverRadius: 0.78,
    hubRadius: 0.18,
    bladeLength: 0.65,
    bladeWidth: 0.2,
    bladeCount: 3
  },
  gauge: {
    stemRadius: 0.16,
    stemLength: 0.45,
    dialRadius: 0.95,
    dialDepth: 0.24,
    faceRadius: 0.83,
    alarmInner: 0.58,
    alarmOuter: 0.76,
    needleWidth: 0.08,
    needleLength: 0.66,
    hubRadius: 0.11
  }
}
