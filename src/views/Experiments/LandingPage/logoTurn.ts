import { LOGO_REST, LOGO_SWAY, LOGO_TURN_RANGE } from './config'
import type { LogoTurn, PointerPosition } from './types'

const clampToScreen = (value: number): number => Math.min(1, Math.max(-1, value))

/**
 * Where the logo wants to face: its resting angle, turned towards the pointer, with a slow sway
 * that keeps the reflection alive where there is no pointer.
 * @param pointer The pointer on the screen, 0 in the middle and 1 or -1 at the edges.
 * @param seconds Time passed since the logo appeared.
 * @returns The turn to reach.
 */
export const getLogoTurn = (pointer: PointerPosition, seconds: number): LogoTurn => ({
  yaw:
    LOGO_REST.yaw +
    clampToScreen(pointer.x) * LOGO_TURN_RANGE.yaw +
    Math.sin(seconds * LOGO_SWAY.speed) * LOGO_SWAY.yaw,
  pitch: LOGO_REST.pitch + clampToScreen(pointer.y) * LOGO_TURN_RANGE.pitch
})
