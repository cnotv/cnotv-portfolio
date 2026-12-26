import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BuiltShape } from './types'

type Point = [x: number, y: number, z: number]

const FULL_TURN = Math.PI * 2

// Every triangle gets a normal of its own, which is what keeps the edges as hard as the logo's.
const joinHardEdged = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const loose = parts.map((part) => (part.index ? part.toNonIndexed() : part))
  loose.forEach((part) => part.deleteAttribute('uv'))
  const joined = mergeGeometries(loose)
  joined.computeVertexNormals()
  return joined
}

const box = (size: Point, middle: Point): THREE.BufferGeometry =>
  new THREE.BoxGeometry(...size).translate(...middle)

const buildLighthouse = (): THREE.BufferGeometry => {
  const drum = (top: number, bottom: number, from: number, to: number): THREE.BufferGeometry =>
    new THREE.CylinderGeometry(top, bottom, to - from, 12).translate(0, (from + to) / 2, 0)
  const railPosts = Array.from({ length: 12 }, (_, post) => {
    const angle = (post / 12) * FULL_TURN
    return box([0.03, 0.18, 0.03], [Math.cos(angle) * 0.41, 1.17, Math.sin(angle) * 0.41])
  })
  return joinHardEdged([
    drum(0.72, 0.85, -1.6, -1.42),
    drum(0.6, 0.66, -1.42, -1.28),
    drum(0.3, 0.5, -1.28, 1),
    // Raised bands stand in for the painted stripes, since everything is white
    drum(0.475, 0.512, -0.95, -0.55),
    drum(0.405, 0.442, -0.15, 0.25),
    drum(0.45, 0.32, 1, 1.09),
    drum(0.43, 0.43, 1.25, 1.28),
    ...railPosts,
    drum(0.2, 0.2, 1.09, 1.52),
    drum(0.3, 0.3, 1.5, 1.56),
    drum(0.02, 0.28, 1.56, 1.88),
    box([0.24, 0.42, 0.12], [0, -1.07, 0.46])
  ])
}

/** Builds each object that is generated rather than loaded, at any size and place. */
export const SHAPE_BUILDERS: Record<BuiltShape, () => THREE.BufferGeometry> = {
  lighthouse: buildLighthouse
}

/**
 * Centres a shape on its own middle and scales it, so it turns in place at any canvas size.
 * @param geometry The shape, which is changed in place.
 * @param radius The radius of the sphere it should just fit in.
 * @returns The same geometry.
 */
export const fitShape = (geometry: THREE.BufferGeometry, radius: number): THREE.BufferGeometry => {
  geometry.center().computeBoundingSphere()
  const scale = radius / (geometry.boundingSphere?.radius || 1)
  return geometry.scale(scale, scale, scale)
}
