import { LOGO_REST, LOGO_SCROLL_YAW, LOGO_SWAY, LOGO_TURN_RANGE } from './config'
import type { LogoTurn, PointerPosition } from './types'

const clampToOne = (value: number): number => Math.min(1, Math.max(0, value))
const clampToScreen = (value: number): number => Math.min(1, Math.max(-1, value))

/**
 * Where the logo wants to face: its resting angle, turned towards the pointer and sideways as
 * the page scrolls, with a slow sway that keeps it alive where there is no pointer.
 * @param pointer The pointer on the screen, 0 in the middle and 1 or -1 at the edges.
 * @param seconds Time passed since the logo appeared.
 * @param scrolledScreens How far the page is scrolled, in screen heights.
 * @returns The turn to reach.
 */
export const getLogoTurn = (
  pointer: PointerPosition,
  seconds: number,
  scrolledScreens: number
): LogoTurn => ({
  yaw:
    LOGO_REST.yaw +
    clampToScreen(pointer.x) * LOGO_TURN_RANGE.yaw +
    clampToOne(scrolledScreens) * LOGO_SCROLL_YAW +
    Math.sin(seconds * LOGO_SWAY.speed) * LOGO_SWAY.yaw,
  pitch: LOGO_REST.pitch + clampToScreen(pointer.y) * LOGO_TURN_RANGE.pitch
})
