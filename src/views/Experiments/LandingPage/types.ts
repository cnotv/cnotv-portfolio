/** One step of a workflow: its name and what happens in it. */
interface WorkStep {
  name: string
  text: string
}

/** A step with a picture of it. */
export interface PhaseStep extends WorkStep {
  image: { src: string; alt: string }
}

/** Where a step stands while its workflow plays. */
export type StepState = 'explained' | 'current' | 'waiting'

/** How far a workflow has played, for its diagram to draw. */
export interface StepPlayback {
  explainedCount: number
  isRunning: boolean
  /** Whether the current step goes on by itself, which it doesn't while the page scrolls it. */
  isPlaying: boolean
  /** How long the current step is explained for. */
  seconds: number
  /** Goes to a step. Missing when nothing plays, because every step then shows at once. */
  pick?: (step: number) => void
}

/** A moment of a workflow. */
export interface StepPosition {
  /** The step being explained, or the number of steps once all are. */
  step: number
  /** How long it has been explained for. */
  seconds: number
}

/**
 * The part of a diagram's line that runs into one step, as one path for each branch of it.
 * Every path is written backwards, from the step: that way the dashes of branches that end together
 * lie on each other.
 */
export type TrailStretch = string[]

/** A place in a workflow's drawing, in its own units. */
export interface FlowPoint {
  x: number
  y: number
}

/** The part of the plane that a workflow's drawing takes. */
export interface FlowBox extends FlowPoint {
  width: number
  height: number
}

/** A side project, with the link to it. */
export interface SideProject extends WorkStep {
  preview: { video: string; poster: string; label: string }
  links: { label: string; url: string; opensNewTab?: boolean }[]
}

/** Where the pointer is on the screen, from -1 at the left or top edge to 1 at the other. */
export interface PointerPosition {
  x: number
  y: number
}

/** How far an object is turned sideways and tipped, in radians. */
export interface ObjectTurn {
  yaw: number
  pitch: number
}

/** How an object is shown. */
export interface ObjectLook {
  radius: number
  rest: ObjectTurn
  /** How bright the side away from the light stays, from 0 to 1. */
  shade: number
  /** How much darker the object gets towards its foot, from 0 to 1. */
  footShadow: number
}

/** An object's scene, ready to draw into its canvas. */
export interface ObjectStage {
  /** Fits the drawing to the canvas's size on the page, in pixels. */
  resize: (width: number, height: number) => void
  /** Lights the object for the dark or the light page. */
  setDark: (isDark: boolean) => void
  /** Turns the object part of the way, from 0 to 1, to where it should face, and draws it. */
  draw: (turn: ObjectTurn, share: number) => void
  dispose: () => void
}

/** Which side the next image comes from: 1 is the right, for going on, and -1 the left. */
export type BendDirection = 1 | -1

/** The sheet that bends one image into the next, ready to draw into its canvas. */
export interface BendStage {
  /** Takes the two images, and the canvas's size at that moment. */
  setImages: (before: HTMLImageElement, after: HTMLImageElement, direction: BendDirection) => void
  /** Draws the change part of the way, from 0 to 1. */
  draw: (share: number) => void
  dispose: () => void
}
