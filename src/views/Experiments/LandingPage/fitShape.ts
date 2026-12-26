import type * as THREE from 'three'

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
