import { describe, it, expect } from 'vitest'
import { getObjectTurn, getScrolledScreens } from './objectTurn'
import { OBJECT_SCROLL_YAW, OBJECT_SWAY, OBJECT_TURN_RANGE } from './config'

const centre = { x: 0, y: 0 }
const rest = { yaw: -0.12, pitch: 0.17 }

describe('getObjectTurn', () => {
  it('rests at its own angle with the pointer in the middle and no time passed', () => {
    // Act
    const turn = getObjectTurn(rest, centre, 0, 0)

    // Assert
    expect(turn).toEqual(rest)
  })

  it.each([
    { edge: 'right', pointer: { x: 1, y: 0 }, yaw: OBJECT_TURN_RANGE.yaw, pitch: 0 },
    { edge: 'left', pointer: { x: -1, y: 0 }, yaw: -OBJECT_TURN_RANGE.yaw, pitch: 0 },
    { edge: 'bottom', pointer: { x: 0, y: 1 }, yaw: 0, pitch: OBJECT_TURN_RANGE.pitch }
  ])('turns towards a pointer at the $edge edge', ({ pointer, yaw, pitch }) => {
    // Act
    const turn = getObjectTurn(rest, pointer, 0, 0)

    // Assert
    expect(turn.yaw).toBeCloseTo(rest.yaw + yaw)
    expect(turn.pitch).toBeCloseTo(rest.pitch + pitch)
  })

  it('never turns further than the edge of the screen asks for', () => {
    // Act
    const [edge, beyond] = [
      getObjectTurn(rest, { x: 1, y: 1 }, 0, 0),
      getObjectTurn(rest, { x: 9, y: 9 }, 0, 0)
    ]

    // Assert
    expect(beyond).toEqual(edge)
  })

  it.each([
    { place: 'half a screen before', screens: -0.5, share: -0.5 },
    { place: 'half a screen past', screens: 0.5, share: 0.5 },
    { place: 'one screen past', screens: 1, share: 1 },
    { place: 'far past', screens: 6, share: 1 }
  ])('turns sideways only, by $share of its scroll turn, $place', ({ screens, share }) => {
    // Act
    const turn = getObjectTurn(rest, centre, 0, screens)

    // Assert
    expect(turn.yaw).toBeCloseTo(rest.yaw + share * OBJECT_SCROLL_YAW)
    expect(turn.pitch).toBe(rest.pitch)
  })

  it('sways within its amount as time passes', () => {
    // Act
    const yaws = Array.from(
      { length: 200 },
      (_, second) => getObjectTurn(rest, centre, second, 0).yaw
    )

    // Assert
    expect(Math.max(...yaws)).toBeLessThanOrEqual(rest.yaw + OBJECT_SWAY.yaw)
    expect(Math.min(...yaws)).toBeGreaterThanOrEqual(rest.yaw - OBJECT_SWAY.yaw)
    expect(new Set(yaws).size).toBeGreaterThan(1)
  })
})

describe('getScrolledScreens', () => {
  it.each([
    { place: 'near the top, before any scroll', middle: 200, scrolled: 0, expected: 0 },
    { place: 'near the top, half a screen on', middle: 200, scrolled: 500, expected: 0.5 },
    { place: 'low on the first screen, before any scroll', middle: 700, scrolled: 0, expected: 0 },
    { place: 'far down, entering from below', middle: 3000, scrolled: 2000, expected: -0.5 },
    { place: 'far down, in the middle', middle: 3000, scrolled: 2500, expected: 0 }
  ])('is $expected for an object $place', ({ middle, scrolled, expected }) => {
    expect(getScrolledScreens(middle, scrolled, 1000)).toBeCloseTo(expected)
  })
})
