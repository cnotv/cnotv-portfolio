import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  LOGO_BEND,
  LOGO_BRIGHTNESS,
  LOGO_CAMERA,
  LOGO_MAX_PIXEL_RATIO,
  LOGO_MODEL,
  LOGO_REFLECTION,
  LOGO_REFLECTIVITY,
  LOGO_STEEL_COLOR
} from './config'
import type { LogoStage, LogoTurn } from './types'

const modelLoader = new GLTFLoader()
const textureLoader = new THREE.TextureLoader()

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

const VERTEX_SHADER = `
uniform float bend;
varying vec3 vNormalLeaning;
varying vec3 vFromCamera;

void main() {
  vec4 seen = modelViewMatrix * vec4(position, 1.0);
  // Interpolated without its length being evened out here, so the few large triangles of a flat
  // face do not show in the reflection
  vNormalLeaning = normalMatrix * (normal + position * bend);
  vFromCamera = seen.xyz;
  gl_Position = projectionMatrix * seen;
}`

const FRAGMENT_SHADER = `
#include <common>
uniform sampler2D surroundings;
uniform vec3 steel;
uniform float reflectivity;
uniform float brightness;
varying vec3 vNormalLeaning;
varying vec3 vFromCamera;

void main() {
  vec3 facing = normalize(vNormalLeaning);
  vec3 mirrored = reflect(normalize(vFromCamera), facing);
  vec3 garden = texture2D(surroundings, equirectUv(mirrored)).rgb;
  // Light from above and a little to the left keeps the cut edges readable without the mirror
  float light = 0.3 + 1.1 * max(0.0, dot(facing, normalize(vec3(-0.35, 0.9, 0.3))));
  gl_FragColor = vec4(mix(steel * light, garden, reflectivity) * brightness, 1.0);
  #include <colorspace_fragment>
}`

const loadReflection = async (): Promise<THREE.Texture> => {
  const reflection = await textureLoader.loadAsync(LOGO_REFLECTION)
  reflection.colorSpace = THREE.SRGBColorSpace
  // Smaller copies would be picked along the line where the image meets itself, drawing it
  reflection.generateMipmaps = false
  reflection.minFilter = THREE.LinearFilter
  reflection.wrapS = THREE.RepeatWrapping
  return reflection
}

// Steel that mirrors the softened garden a little. Three.js's full metal material blocks a phone for seconds while it compiles.
const createChrome = (surroundings: THREE.Texture): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      surroundings: { value: surroundings },
      steel: { value: new THREE.Color(LOGO_STEEL_COLOR) },
      reflectivity: { value: LOGO_REFLECTIVITY },
      bend: { value: LOGO_BEND },
      brightness: { value: LOGO_BRIGHTNESS.light }
    }
  })

/**
 * Builds the chrome logo's scene on a see-through canvas, lit only by the garden it mirrors.
 * @param canvas The canvas to draw into.
 * @returns The stage. It rejects when WebGL or one of the files is missing.
 */
export const createLogoStage = async (canvas: HTMLCanvasElement): Promise<LogoStage> => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, LOGO_MAX_PIXEL_RATIO))

  const [geometry, reflection] = await Promise.all([loadLogoGeometry(), loadReflection()])
  const chrome = createChrome(reflection)
  const logo = new THREE.Mesh(geometry, chrome)

  const scene = new THREE.Scene()
  scene.add(logo)

  const { fieldOfView, near, far, distance } = LOGO_CAMERA
  const camera = new THREE.PerspectiveCamera(fieldOfView, 1, near, far)
  camera.position.z = distance

  const dispose = (): void => {
    ;[geometry, chrome, reflection, renderer].forEach((resource) => resource.dispose())
  }
  return { renderer, scene, camera, logo, chrome, dispose }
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
  stage.chrome.uniforms.brightness.value = isDark ? LOGO_BRIGHTNESS.dark : LOGO_BRIGHTNESS.light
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
