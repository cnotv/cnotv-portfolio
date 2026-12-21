import type * as THREE from 'three'
import type { CoordinateTuple } from '@webgamekit/threejs'

/** Where the logo's feet start, asleep in the corner, and where they land. */
export interface LogoJumpPath {
  start: CoordinateTuple
  end: CoordinateTuple
}

/** The logo's pose at one instant of the intro, pivoting on the centre of its base. */
export interface LogoIntroPose {
  feet: CoordinateTuple
  tilt: number
  yaw: number
  eyeOpenness: number
  lightProgress: number
  done: boolean
}

/** The room's wall and floor, lit by the same lights as the logo. */
export interface Room {
  meshes: THREE.Mesh[]
  materials: THREE.MeshStandardMaterial[]
  /** The room's own repeat of the paper texture, to dispose with the room. */
  paper: THREE.Texture
}

/** The offset from the logo's feet to its origin, at rest. */
export interface LogoRest {
  feetOffset: THREE.Vector3
}

/** The skills city scene, ready to render into its own canvas. */
export interface SkillsCityStage {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.OrthographicCamera
  outline: THREE.Vector3[]
  districts: THREE.Object3D[]
  movers: CityMover[]
  /** The blank screen on the sign behind the city, which the page's LED display covers. */
  screen: THREE.Object3D | null
}

/** Where a part of the city sits on the canvas, as fractions of the canvas's width and height. */
export interface CanvasRect {
  left: number
  top: number
  width: number
  height: number
}

/** How a moving part of the city moves, as tagged on its node in Blender. */
export type MotionKind =
  | 'spin'
  | 'swing'
  | 'bob'
  | 'slide'
  | 'puff'
  | 'grow'
  | 'pulse'
  | 'stretch'
  | 'arc'
  | 'route'

/** One moving part, with the motion it plays and the pose it moves from. */
export interface CityMover {
  object: THREE.Object3D
  kind: MotionKind
  axis: 'x' | 'y' | 'z'
  speed: number
  amount: number
  phase: number
  lift: number
  basePosition: THREE.Vector3
  baseRotation: THREE.Euler
  baseScale: THREE.Vector3
  fadeMaterials: THREE.Material[]
  /** The course a `route` part sails, in the model's ground plane; empty for every other kind. */
  route: RouteSegment[]
}

/** One straight leg of a course, in Blender's ground plane, and how far along the course it starts. */
export interface RouteSegment {
  startX: number
  startY: number
  endX: number
  endY: number
  offset: number
  length: number
}

/** Where a part sailing a course is, in Blender's ground plane, and the way it is heading. */
export interface RouteSpot {
  x: number
  y: number
  heading: number
}

/** One market sector's avatar: its model and the camera that frames it. */
export interface SectorAvatar {
  object: THREE.Object3D
  camera: THREE.OrthographicCamera
}

/** The market avatars' shared renderer and scene, one avatar per sector in page order. */
export interface AvatarStage {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  avatars: (SectorAvatar | null)[]
}

/** A rectangle in WebGL viewport terms: pixels from the canvas's bottom-left corner. */
export interface ViewportRect {
  x: number
  y: number
  width: number
  height: number
}

/** A point in the market section's own pixel space. */
export interface TracePoint {
  x: number
  y: number
}

/** One arrow from the city to a sector, as an SVG path and the point it arrives at. */
export interface SectorTrace {
  path: string
  end: TracePoint
}

/** One role's achievements in a skill's drawer, with where and when they happened. */
export interface SkillHighlight {
  company: string
  period: string
  points: string[]
}

/** An area of work: its district in the skills city and what its drawer shows a recruiter. */
export interface SkillArea {
  district: string
  title: string
  line: string
  tools: string[]
  highlights: SkillHighlight[]
  quote?: { text: string; author: string; url: string }
}

/** Where a spotlight hangs relative to what it lights, and the shape of its beam. */
export interface SpotPlacement {
  color: number
  intensity: number
  side: number
  height: number
  forward: number
  angle: number
  penumbra: number
}

/** A directional light: its colour, strength and where it shines from. */
export interface KeyLight {
  color: number
  intensity: number
  position: readonly [number, number, number]
}

/** A finish for the hero room: its colours, its lights and how the logo is made. */
export interface HeroLook {
  label: string
  wallColor: number
  floorColor: number
  logoColor: number
  logoRoughness: number
  logoMetalness: number
  /** Whether the room and logo are cardstock, with grain, fibres and tooth. */
  paper: boolean
  embossStrength: number
  rimStrength: number
  ambientIntensity: number
  key: KeyLight
  spot: SpotPlacement
  /** How far shadows blur at their edges, in shadow map texels. */
  shadowRadius: number
  /** Dark text for a light page, instead of light text for a dark one. */
  ink: boolean
  /** How strongly the logo mirrors the looping video of the skills city; 0 for no reflection. */
  reflection: number
  /** How blurred the reflection is, from 0 for a sharp mirror to 1 for the softest. */
  reflectionBlur: number
}

/** Everything in the hero a look changes: the lights, the room and the logo. */
export interface HeroLookParts {
  ambientLight: THREE.AmbientLight
  keyLight: THREE.DirectionalLight
  spot: THREE.SpotLight
  wallMaterial: THREE.MeshStandardMaterial
  floorMaterial: THREE.MeshStandardMaterial
  roomPaper: THREE.Texture
  logoMaterial: THREE.MeshStandardMaterial
  logoPaper: THREE.Texture
  emboss: THREE.IUniform<number>
  rim: THREE.IUniform<number>
  /** How strongly the logo mirrors the video, and the video itself once the mirror finish is on. */
  reflection: THREE.IUniform<number>
  reflectionMap: THREE.IUniform<THREE.Texture | null>
  reflectionShift: THREE.IUniform<number>
  reflectionBlur: THREE.IUniform<number>
}

/** A point on the wall the pipe works hang on, in scene units: x across, y up. */
export interface WallPoint {
  x: number
  y: number
}

/** The workflows the pipe works carry, each in its own colour, and the live site that feeds them. */
export type PipeLaneId = 'site' | 'ai' | 'ci' | 'debug'

/** The plumbing fixture that stands for a station. */
export type FixtureKind = 'tank' | 'valve' | 'pump' | 'gauge'

/** Which pipe a station sits on: up the left, across the top, down the right, along the bottom. */
export type PipeSide = 'left' | 'top' | 'right' | 'bottom'

/** A workflow: its name and the colour its pipes and liquid are. */
export interface PipeLane {
  id: PipeLaneId
  title: string
  color: number
}

/** One step of the flow, as a fixture on a pipe with its explanation beside it. */
export interface PipeStation {
  id: string
  lane: PipeLaneId
  side: PipeSide
  fixture: FixtureKind
  title: string
  text: string
  /** Stages of the step in order, each listing the parts that run side by side. */
  diagram?: readonly (readonly string[])[]
}

/** Where a station's explanation goes in the grid, on a wide page and on a narrow one. */
export interface StationPlacement {
  wideRow: number
  wideColumn: string
  narrowRow: number
}

/** A station's explanation as laid out, in pixels from the top left corner of the pipe works. */
export interface PlacedCard {
  id: string
  left: number
  top: number
  width: number
  height: number
}

/** A point on the wall that belongs to one station: its fixture, or its sign. */
interface StationPoint {
  id: string
  point: WallPoint
}

/**
 * Where the pipes go on the wall: the three corners they turn, the three places they come out
 * of the wall or go back into it, and every station's fixture and sign.
 */
export interface PipeFrame {
  corners: { bottomLeft: WallPoint; topLeft: WallPoint; topRight: WallPoint }
  ports: { site: WallPoint; outlet: WallPoint; returnInlet: WallPoint }
  stations: StationPoint[]
  signs: StationPoint[]
}

/** A point the flow passes: a station, a corner, or a port where the pipe meets the wall. */
export interface PipeWaypoint {
  point: WallPoint
  kind: 'station' | 'corner' | 'port'
  /** The workflow the pipe carries from here on, or null to keep the one before. */
  lane: PipeLaneId | null
  stationId: string | null
}

/** A straight run of pipe between two waypoints of one chain, in its workflow's colour. */
export interface PipeSegment {
  start: WallPoint
  end: WallPoint
  lane: PipeLaneId
  /** Which pipe it belongs to: the main one, or the one from the hero. */
  chain: number
  /** Whether a bend into the next run, or into the wall, takes the place of each end. */
  startsAtBend: boolean
  endsAtBend: boolean
  /** The station whose liquid fills this run: the next one along, or the last one for a tail. */
  leadsTo: string
}

/** Where a run's glass window lies along it, from its start, in scene units. */
export interface RunWindow {
  from: number
  length: number
}

/** When a run's window fills, in scene units the liquid has flowed since its station started. */
export interface ScheduledRun {
  segment: PipeSegment
  window: RunWindow
  flowFrom: number
}

/** The liquid's timetable: each window, and how far the liquid flows to reach each station. */
export interface FlowSchedule {
  runs: ScheduledRun[]
  arrivals: Record<string, number>
  /** How far the liquid flows before the last window of each station is full. */
  lengths: Record<string, number>
}

/** A part of a fixture that moves once the liquid reaches its station. */
export interface FixtureMover {
  object: THREE.Object3D
  kind: 'wheel' | 'fan' | 'needle'
  stationId: string
}

/** The pipe works scene, ready to lay out to the page and render into its own canvas. */
export interface PipeWorksStage {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.OrthographicCamera
  light: THREE.DirectionalLight
  /** The pipes, fixtures and signs, built again whenever the explanations beside them move. */
  works: THREE.Group
  movers: FixtureMover[]
  /** One instance of liquid per window, stretched along its run as it fills. */
  liquid: THREE.InstancedMesh | null
  schedule: FlowSchedule
}

/** What the pipe works are fitted to: the canvas size, the frame and the page's lettering. */
export interface PipeWorksLayout {
  width: number
  height: number
  frame: PipeFrame
  pixelsPerUnit: number
  fontFamily: string
}
