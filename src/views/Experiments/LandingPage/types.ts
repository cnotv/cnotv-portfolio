import type * as THREE from 'three'

/** One step of a workflow: its name and what happens in it. */
export interface WorkStep {
  name: string
  text: string
}

/** A side project, with the link to it. */
export interface SideProject extends WorkStep {
  linkLabel: string
  url: string
}

/** Where the pointer is on the screen, from -1 at the left or top edge to 1 at the other. */
export interface PointerPosition {
  x: number
  y: number
}

/** How far the logo is turned sideways and tipped, in radians. */
export interface LogoTurn {
  yaw: number
  pitch: number
}

/** The logo's scene, ready to draw into its canvas. */
export interface LogoStage {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  logo: THREE.Mesh
  marble: THREE.ShaderMaterial
  dispose: () => void
}
