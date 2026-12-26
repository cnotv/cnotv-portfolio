import * as THREE from 'three'
import { BEND_CAMERA, BEND_COLOR_SPLIT, BEND_MARGIN } from './config'
import { BEND_FRAGMENT_SHADER, BEND_VERTEX_SHADER } from './bendShader'
import { createCanvasPainter } from './sharedRenderer'
import type { BendDirection, BendStage } from './types'

const SHEET_HEIGHT = 1
const SHEET_CUTS = { across: 24, upright: 40 }

/**
 * Builds the sheet that bends one image into the next.
 * @param canvas The canvas to draw into, larger than the images by the margin on every side.
 * @returns The stage. It throws when WebGL is missing.
 */
export const createBendStage = (canvas: HTMLCanvasElement): BendStage => {
  const painter = createCanvasPainter(canvas)
  const textures = new Map<HTMLImageElement, THREE.Texture>()
  const uniforms = {
    before: { value: null as THREE.Texture | null },
    after: { value: null as THREE.Texture | null },
    share: { value: 0 },
    direction: { value: 1 },
    colorSplit: { value: BEND_COLOR_SPLIT }
  }
  const geometry = new THREE.PlaneGeometry(1, SHEET_HEIGHT, SHEET_CUTS.across, SHEET_CUTS.upright)
  const material = new THREE.ShaderMaterial({
    vertexShader: BEND_VERTEX_SHADER,
    fragmentShader: BEND_FRAGMENT_SHADER,
    uniforms
  })
  const sheet = new THREE.Mesh(geometry, material)
  const scene = new THREE.Scene()
  scene.add(sheet)

  const { fieldOfView, near, far } = BEND_CAMERA
  const camera = new THREE.PerspectiveCamera(fieldOfView, 1, near, far)
  // Far enough that the flat sheet covers the image on the page to the pixel
  const seenHeight = SHEET_HEIGHT * (1 + BEND_MARGIN * 2)
  camera.position.z = seenHeight / 2 / Math.tan(THREE.MathUtils.degToRad(fieldOfView / 2))

  const getTexture = (image: HTMLImageElement): THREE.Texture => {
    const known = textures.get(image)
    if (known) return known
    const texture = new THREE.Texture(image)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = painter.maxAnisotropy
    texture.needsUpdate = true
    textures.set(image, texture)
    return texture
  }

  return {
    setImages: (before: HTMLImageElement, after: HTMLImageElement, direction: BendDirection) => {
      uniforms.before.value = getTexture(before)
      uniforms.after.value = getTexture(after)
      uniforms.direction.value = direction
      sheet.scale.x = canvas.width / canvas.height
      camera.aspect = canvas.width / canvas.height
      camera.updateProjectionMatrix()
    },
    draw: (share) => {
      uniforms.share.value = share
      painter.paint(scene, camera)
    },
    dispose: () => {
      textures.forEach((texture) => texture.dispose())
      geometry.dispose()
      material.dispose()
      painter.release()
    }
  }
}
