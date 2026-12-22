import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  LOGO_BRIGHTNESS,
  LOGO_CAMERA,
  LOGO_MAX_PIXEL_RATIO,
  LOGO_MODEL,
  LOGO_VEINS
} from './config'
import { MARBLE_FRAGMENT_SHADER, MARBLE_VERTEX_SHADER } from './marbleShader'
import type { LogoStage, LogoTurn } from './types'

const modelLoader = new GLTFLoader()

const findMesh = (model: THREE.Object3D): THREE.Mesh | undefined =>
  model.getObjectsByProperty('isMesh', true)[0] as THREE.Mesh | undefined

// One unit wide and centred on its own middle, so it turns in place at any canvas size.
const loadLogoGeometry = async (): Promise<THREE.BufferGeometry> => {
  const { scene } = await modelLoader.loadAsync(LOGO_MODEL)
  scene.updateMatrixWorld(true)
  const mesh = findMesh(scene)
  if (!mesh) throw new Error(`${LOGO_MODEL} holds no mesh`)
  const geometry = mesh.geometry.applyMatrix4(mesh.matrixWorld).center()
  const { x: width = 1 } = geometry.boundingBox?.getSize(new THREE.Vector3()) ?? {}
  return geometry.scale(1 / width, 1 / width, 1 / width)
}

// A material of its own: Three.js's full ones block a phone for seconds while they compile.
const createMarble = (): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    vertexShader: MARBLE_VERTEX_SHADER,
    fragmentShader: MARBLE_FRAGMENT_SHADER,
    uniforms: {
      veinStrength: { value: LOGO_VEINS },
      brightness: { value: LOGO_BRIGHTNESS.light }
    }
  })

/**
 * Builds the marble logo's scene on a see-through canvas.
 * @param canvas The canvas to draw into.
 * @returns The stage. It rejects when WebGL or the model is missing.
 */
export const createLogoStage = async (canvas: HTMLCanvasElement): Promise<LogoStage> => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, LOGO_MAX_PIXEL_RATIO))

  const geometry = await loadLogoGeometry()
  const marble = createMarble()
  const logo = new THREE.Mesh(geometry, marble)

  const scene = new THREE.Scene()
  scene.add(logo)

  const { fieldOfView, near, far, distance } = LOGO_CAMERA
  const camera = new THREE.PerspectiveCamera(fieldOfView, 1, near, far)
  camera.position.z = distance

  const dispose = (): void => {
    ;[geometry, marble, renderer].forEach((resource) => resource.dispose())
  }
  return { renderer, scene, camera, logo, marble, dispose }
}

/**
 * Fits the drawing to the canvas's size on the page.
 * @param stage The logo's stage.
 * @param width The canvas's width, in pixels.
 * @param height The canvas's height, in pixels.
 */
export const resizeLogoStage = (stage: LogoStage, width: number, height: number): void => {
  if (width === 0 || height === 0) return
  stage.renderer.setSize(width, height, false)
  stage.camera.aspect = width / height
  stage.camera.updateProjectionMatrix()
}

/**
 * Lights the logo for the light or the dark page.
 * @param stage The logo's stage.
 * @param isDark Whether the page is dark.
 */
export const setLogoBrightness = (stage: LogoStage, isDark: boolean): void => {
  stage.marble.uniforms.brightness.value = isDark ? LOGO_BRIGHTNESS.dark : LOGO_BRIGHTNESS.light
}

/**
 * Turns the logo part of the way to where it should face, and draws it.
 * @param stage The logo's stage.
 * @param turn The turn to reach.
 * @param share How much of the remaining turn to make, from 0 to 1.
 */
export const drawLogo = (stage: LogoStage, turn: LogoTurn, share: number): void => {
  const { rotation } = stage.logo
  rotation.set(
    THREE.MathUtils.lerp(rotation.x, turn.pitch, share),
    THREE.MathUtils.lerp(rotation.y, turn.yaw, share),
    0
  )
  stage.renderer.render(stage.scene, stage.camera)
}
