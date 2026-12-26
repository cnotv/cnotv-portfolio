/** One step of a workflow: its name and what happens in it. */
export interface WorkStep {
  name: string
  text: string
}

/** Where a step stands while its workflow plays. */
export type StepState = 'explained' | 'current' | 'waiting'

/** How far a workflow has played, for its diagram to draw. */
export interface StepPlayback {
  explainedCount: number
  isRunning: boolean
  /** How long the current step is explained for. */
  seconds: number
}

/** The part of a diagram's line that belongs to one step, along the way the line runs. */
export interface TrailStretch {
  from: number
  to: number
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

/** The objects that are generated in code. */
export type BuiltShape = 'containers' | 'pullRequest' | 'beetle' | 'lighthouse'

/** Every object the page can show. */
export type ObjectShape = 'logo' | BuiltShape

/** How an object is shown. */
export interface ObjectLook {
  radius: number
  rest: ObjectTurn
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
