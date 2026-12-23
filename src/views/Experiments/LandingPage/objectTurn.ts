import { OBJECT_SCROLL_YAW, OBJECT_SWAY, OBJECT_TURN_RANGE } from './config'
import type { ObjectTurn, PointerPosition } from './types'

const clampToScreen = (value: number): number => Math.min(1, Math.max(-1, value))

/**
 * How far the page is scrolled from where an object looks its best: as the page opens for one on
 * the first screen, otherwise in the middle of the screen.
 * @param middle The object's middle, in pixels from the top of the page.
 * @param scrolled How far the page is scrolled, in pixels.
 * @param screenHeight The screen's height, in pixels.
 * @returns The distance in screen heights, negative before the object gets there.
 */
export const getScrolledScreens = (
  middle: number,
  scrolled: number,
  screenHeight: number
): number => (scrolled - (middle < screenHeight ? 0 : middle - screenHeight / 2)) / screenHeight

/**
 * Where an object wants to face: its resting angle, turned towards the pointer and sideways as
 * the page scrolls, with a slow sway that keeps it alive where there is no pointer.
 * @param rest The angle it rests at.
 * @param pointer The pointer on the screen, 0 in the middle and 1 or -1 at the edges.
 * @param seconds Time passed since the object appeared.
 * @param scrolledScreens How far the page is scrolled past the object's best view, in screen heights.
 * @returns The turn to reach.
 */
export const getObjectTurn = (
  rest: ObjectTurn,
  pointer: PointerPosition,
  seconds: number,
  scrolledScreens: number
): ObjectTurn => ({
  yaw:
    rest.yaw +
    clampToScreen(pointer.x) * OBJECT_TURN_RANGE.yaw +
    clampToScreen(scrolledScreens) * OBJECT_SCROLL_YAW +
    Math.sin(seconds * OBJECT_SWAY.speed) * OBJECT_SWAY.yaw,
  pitch: rest.pitch + clampToScreen(pointer.y) * OBJECT_TURN_RANGE.pitch
})
