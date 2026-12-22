import { describe, it, expect } from 'vitest'
import { fitShape, SHAPE_BUILDERS } from './objectShapes'

describe('SHAPE_BUILDERS', () => {
  it.each(Object.entries(SHAPE_BUILDERS))('builds a drawable %s of the asked size', (_, build) => {
    // Act
    const geometry = fitShape(build(), 0.5)
    geometry.computeBoundingSphere()

    // Assert
    const { position, normal } = geometry.attributes
    expect([...position.array, ...normal.array].every(Number.isFinite)).toBe(true)
    expect(geometry.boundingSphere?.radius).toBeCloseTo(0.5)
    expect(geometry.boundingSphere?.center.length()).toBeCloseTo(0, 1)
  })
})
