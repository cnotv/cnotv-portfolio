import * as THREE from 'three'
import { describe, it, expect } from 'vitest'
import { fitShape } from './fitShape'

describe('fitShape', () => {
  it.each([
    { size: 'a small shape', side: 0.01 },
    { size: 'a large shape', side: 40 }
  ])('centres $size and brings it to the asked radius', ({ side }) => {
    // Arrange
    const offCentre = new THREE.BoxGeometry(side, side * 2, side).translate(side * 3, 0, -side)

    // Act
    const geometry = fitShape(offCentre, 0.5)
    geometry.computeBoundingSphere()

    // Assert
    expect(geometry.boundingSphere?.radius).toBeCloseTo(0.5)
    expect(geometry.boundingSphere?.center.length()).toBeCloseTo(0)
  })
})
