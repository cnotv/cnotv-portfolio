import { describe, it, expect } from 'vitest'
import { getLogoTurn } from './logoTurn'
import { LOGO_REST, LOGO_SCROLL_YAW, LOGO_SWAY, LOGO_TURN_RANGE } from './config'

const centre = { x: 0, y: 0 }

describe('getLogoTurn', () => {
  it('rests at its own angle with the pointer in the middle and no time passed', () => {
    // Act
    const turn = getLogoTurn(centre, 0, 0)

    // Assert
    expect(turn).toEqual(LOGO_REST)
  })

  it.each([
    { edge: 'right', pointer: { x: 1, y: 0 }, yaw: LOGO_TURN_RANGE.yaw, pitch: 0 },
    { edge: 'left', pointer: { x: -1, y: 0 }, yaw: -LOGO_TURN_RANGE.yaw, pitch: 0 },
    { edge: 'bottom', pointer: { x: 0, y: 1 }, yaw: 0, pitch: LOGO_TURN_RANGE.pitch }
  ])('turns towards a pointer at the $edge edge', ({ pointer, yaw, pitch }) => {
    // Act
    const turn = getLogoTurn(pointer, 0, 0)

    // Assert
    expect(turn.yaw).toBeCloseTo(LOGO_REST.yaw + yaw)
    expect(turn.pitch).toBeCloseTo(LOGO_REST.pitch + pitch)
  })

  it('never turns further than the edge of the screen asks for', () => {
    // Act
    const [edge, beyond] = [getLogoTurn({ x: 1, y: 1 }, 0, 0), getLogoTurn({ x: 9, y: 9 }, 0, 0)]

    // Assert
    expect(beyond).toEqual(edge)
  })

  it.each([
    { place: 'above the top, as a bouncing scroll does', screens: -0.2, share: 0 },
    { place: 'half a screen down', screens: 0.5, share: 0.5 },
    { place: 'one screen down', screens: 1, share: 1 },
    { place: 'far down the page', screens: 6, share: 1 }
  ])('turns sideways only, by $share of its scroll turn, $place', ({ screens, share }) => {
    // Act
    const turn = getLogoTurn(centre, 0, screens)

    // Assert
    expect(turn.yaw).toBeCloseTo(LOGO_REST.yaw + share * LOGO_SCROLL_YAW)
    expect(turn.pitch).toBe(LOGO_REST.pitch)
  })

  it('sways within its amount as time passes', () => {
    // Act
    const yaws = Array.from({ length: 200 }, (_, second) => getLogoTurn(centre, second, 0).yaw)

    // Assert
    expect(Math.max(...yaws)).toBeLessThanOrEqual(LOGO_REST.yaw + LOGO_SWAY.yaw)
    expect(Math.min(...yaws)).toBeGreaterThanOrEqual(LOGO_REST.yaw - LOGO_SWAY.yaw)
    expect(new Set(yaws).size).toBeGreaterThan(1)
  })
})
