import { describe, it, expect } from 'vitest'
import { getObjectTurn } from './objectTurn'
import { OBJECT_SWAY, OBJECT_TURN_RANGE } from './config'

const centre = { x: 0, y: 0 }
const rest = { yaw: -0.12, pitch: 0.17 }

describe('getObjectTurn', () => {
  it('rests at its own angle with the pointer in the middle and no time passed', () => {
    // Act
    const turn = getObjectTurn(rest, centre, 0)

    // Assert
    expect(turn).toEqual(rest)
  })

  it.each([
    { edge: 'right', pointer: { x: 1, y: 0 }, yaw: OBJECT_TURN_RANGE.yaw, pitch: 0 },
    { edge: 'left', pointer: { x: -1, y: 0 }, yaw: -OBJECT_TURN_RANGE.yaw, pitch: 0 },
    { edge: 'bottom', pointer: { x: 0, y: 1 }, yaw: 0, pitch: OBJECT_TURN_RANGE.pitch }
  ])('turns towards a pointer at the $edge edge', ({ pointer, yaw, pitch }) => {
    // Act
    const turn = getObjectTurn(rest, pointer, 0)

    // Assert
    expect(turn.yaw).toBeCloseTo(rest.yaw + yaw)
    expect(turn.pitch).toBeCloseTo(rest.pitch + pitch)
  })

  it('never turns further than the edge of the screen asks for', () => {
    // Act
    const [edge, beyond] = [
      getObjectTurn(rest, { x: 1, y: 1 }, 0),
      getObjectTurn(rest, { x: 9, y: 9 }, 0)
    ]

    // Assert
    expect(beyond).toEqual(edge)
  })

  it('sways within its amount as time passes', () => {
    // Act
    const yaws = Array.from({ length: 200 }, (_, second) => getObjectTurn(rest, centre, second).yaw)

    // Assert
    expect(Math.max(...yaws)).toBeLessThanOrEqual(rest.yaw + OBJECT_SWAY.yaw)
    expect(Math.min(...yaws)).toBeGreaterThanOrEqual(rest.yaw - OBJECT_SWAY.yaw)
    expect(new Set(yaws).size).toBeGreaterThan(1)
  })
})
