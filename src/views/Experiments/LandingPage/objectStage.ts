import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  LOGO_MODEL,
  OBJECT_BRIGHTNESS,
  OBJECT_CAMERA,
  OBJECT_LOOK,
  OBJECT_MAX_PIXEL_RATIO
} from './config'
import { fitShape } from './fitShape'
import { OBJECT_FRAGMENT_SHADER, OBJECT_VERTEX_SHADER } from './objectShader'
import { createCanvasPainter } from './sharedRenderer'
import type { ObjectLook, ObjectStage } from './types'

const modelLoader = new GLTFLoader()

const loadLogo = async (): Promise<THREE.BufferGeometry> => {
  const { scene } = await modelLoader.loadAsync(LOGO_MODEL)
  scene.updateMatrixWorld(true)
  const mesh = scene.getObjectsByProperty('isMesh', true)[0] as THREE.Mesh | undefined
  if (!mesh) throw new Error(`${LOGO_MODEL} holds no mesh`)
  return mesh.geometry.applyMatrix4(mesh.matrixWorld)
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
 * Builds the logo's scene, to be drawn on a see-through canvas.
 * @param canvas The canvas to draw into.
 * @returns The stage. It rejects when WebGL or the logo's model is missing.
 */
export const createObjectStage = async (canvas: HTMLCanvasElement): Promise<ObjectStage> => {
  const { radius, rest } = OBJECT_LOOK
  const geometry = fitShape(await loadLogo(), radius)
  const material = createMaterial(OBJECT_LOOK)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.set(rest.pitch, rest.yaw, 0)
  const scene = new THREE.Scene()
  scene.add(mesh)

  const { fieldOfView, near, far, distance } = OBJECT_CAMERA
  const camera = new THREE.PerspectiveCamera(fieldOfView, 1, near, far)
  camera.position.z = distance

  const painter = createCanvasPainter(canvas)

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
      mesh.rotation.set(
        THREE.MathUtils.lerp(mesh.rotation.x, turn.pitch, share),
        THREE.MathUtils.lerp(mesh.rotation.y, turn.yaw, share),
        0
      )
      painter.paint(scene, camera)
    },
    dispose: () => {
      geometry.dispose()
      material.dispose()
      painter.release()
    }
  }
}
