import { OBJECT_SWAY, OBJECT_TURN_RANGE } from './config'
import type { ObjectTurn, PointerPosition } from './types'

const clampToScreen = (value: number): number => Math.min(1, Math.max(-1, value))

/**
 * Where an object wants to face: its resting angle, turned towards the pointer, with a
 * slow sway that keeps it alive where there is no pointer.
 * @param rest The angle it rests at.
 * @param pointer The pointer on the screen, 0 in the middle and 1 or -1 at the edges.
 * @param seconds Time passed since the object appeared.
 * @returns The turn to reach.
 */
export const getObjectTurn = (
  rest: ObjectTurn,
  pointer: PointerPosition,
  seconds: number
): ObjectTurn => ({
  yaw:
    rest.yaw +
    clampToScreen(pointer.x) * OBJECT_TURN_RANGE.yaw +
    Math.sin(seconds * OBJECT_SWAY.speed) * OBJECT_SWAY.yaw,
  pitch: rest.pitch + clampToScreen(pointer.y) * OBJECT_TURN_RANGE.pitch
})
