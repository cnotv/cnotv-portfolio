import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  LOGO_MODEL,
  OBJECT_BRIGHTNESS,
  OBJECT_CAMERA,
  OBJECT_LOOKS,
  OBJECT_MAX_PIXEL_RATIO
} from './config'
import { OBJECT_FRAGMENT_SHADER, OBJECT_VERTEX_SHADER } from './objectShader'
import { fitShape, SHAPE_BUILDERS } from './objectShapes'
import type { ObjectLook, ObjectShape, ObjectStage } from './types'

const modelLoader = new GLTFLoader()

const loadLogo = async (): Promise<THREE.BufferGeometry> => {
  const { scene } = await modelLoader.loadAsync(LOGO_MODEL)
  scene.updateMatrixWorld(true)
  const mesh = scene.getObjectsByProperty('isMesh', true)[0] as THREE.Mesh | undefined
  if (!mesh) throw new Error(`${LOGO_MODEL} holds no mesh`)
  return mesh.geometry.applyMatrix4(mesh.matrixWorld)
}

// Browsers only allow a page a few WebGL canvases, so all objects are drawn by one that is never
// shown, and each copies its picture from there.
const shared: { renderer: THREE.WebGLRenderer | null; users: number } = { renderer: null, users: 0 }

const borrowRenderer = (): THREE.WebGLRenderer => {
  shared.renderer ??= new THREE.WebGLRenderer({ antialias: true, alpha: true })
  shared.users += 1
  return shared.renderer
}

const returnRenderer = (): void => {
  shared.users -= 1
  if (shared.users > 0) return
  shared.renderer?.dispose()
  shared.renderer = null
}

// A material of its own: Three.js's full ones block a phone for seconds while they compile.
const createMaterial = ({ shade, footShadow, radius }: ObjectLook): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    vertexShader: OBJECT_VERTEX_SHADER,
    fragmentShader: OBJECT_FRAGMENT_SHADER,
    uniforms: {
      brightness: { value: OBJECT_BRIGHTNESS.light },
      shade: { value: shade },
      footShadow: { value: footShadow },
      radius: { value: radius }
    }
  })

/**
 * Builds an object's scene, to be drawn on a see-through canvas.
 * @param canvas The canvas to draw into.
 * @param shape Which object to show.
 * @returns The stage. It rejects when WebGL or the logo's model is missing.
 */
export const createObjectStage = async (
  canvas: HTMLCanvasElement,
  shape: ObjectShape
): Promise<ObjectStage> => {
  const look = OBJECT_LOOKS[shape]
  const { radius, rest } = look
  const geometry = fitShape(shape === 'logo' ? await loadLogo() : SHAPE_BUILDERS[shape](), radius)
  const material = createMaterial(look)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.set(rest.pitch, rest.yaw, 0)
  const scene = new THREE.Scene()
  scene.add(mesh)

  const { fieldOfView, near, far, distance } = OBJECT_CAMERA
  const camera = new THREE.PerspectiveCamera(fieldOfView, 1, near, far)
  camera.position.z = distance

  const renderer = borrowRenderer()
  const source = renderer.domElement
  const context = canvas.getContext('2d')

  return {
    resize: (width, height) => {
      if (width === 0 || height === 0) return
      const pixelRatio = Math.min(window.devicePixelRatio, OBJECT_MAX_PIXEL_RATIO)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    },
    setDark: (isDark) => {
      material.uniforms.brightness.value = isDark ? OBJECT_BRIGHTNESS.dark : OBJECT_BRIGHTNESS.light
    },
    draw: (turn, share) => {
      const { width, height } = canvas
      mesh.rotation.set(
        THREE.MathUtils.lerp(mesh.rotation.x, turn.pitch, share),
        THREE.MathUtils.lerp(mesh.rotation.y, turn.yaw, share),
        0
      )
      // The shared canvas only ever grows: resizing it for each object in turn would be slow
      if (source.width < width || source.height < height)
        renderer.setSize(Math.max(source.width, width), Math.max(source.height, height), false)
      renderer.setViewport(0, 0, width, height)
      renderer.render(scene, camera)
      context?.clearRect(0, 0, width, height)
      context?.drawImage(source, 0, source.height - height, width, height, 0, 0, width, height)
    },
    dispose: () => {
      geometry.dispose()
      material.dispose()
      returnRenderer()
    }
  }
}
