import {
  STEP_SCROLL_EASE,
  STEP_SCROLL_PIXELS,
  STEP_SCROLL_TOP_SPEED,
  STEP_SETTLE_SECONDS,
  STEP_WORDS_PER_SECOND
} from './config'
import type { ScrollBoost, StepState } from './types'

// Below this many seconds the eased speed can't be told from the usual one.
const NOTICEABLE_SECONDS = 0.05

/**
 * How long an explanation stays before the next one takes its place.
 * @param text The explanation.
 * @returns Seconds to notice the text and read it at a brisk pace.
 */
export const readingSeconds = (text: string): number =>
  STEP_SETTLE_SECONDS + text.trim().split(/\s+/).length / STEP_WORDS_PER_SECOND

/**
 * Where a step stands while its workflow plays.
 * @param index The step's place in the workflow.
 * @param explainedCount How many steps are explained so far.
 * @returns Whether the step is explained, being explained or still to come.
 */
export const stepState = (index: number, explainedCount: number): StepState => {
  if (index < explainedCount) return 'explained'
  return index === explainedCount ? 'current' : 'waiting'
}

/**
 * Saves up scrolling as time to play faster.
 * @param savedSeconds The seconds already saved up.
 * @param pixels How far the page scrolled through the workflow; up is negative and saves nothing.
 * @returns The seconds saved up now.
 */
export const saveScroll = (savedSeconds: number, pixels: number): number =>
  savedSeconds + Math.max(pixels, 0) / STEP_SCROLL_PIXELS

/**
 * How far the page scrolls while a workflow stays pinned: enough to play all of its steps.
 * @param texts The explanations of the steps.
 * @returns The distance in pixels.
 */
export const scrollRoom = (texts: string[]): number =>
  texts.reduce((pixels, text) => pixels + readingSeconds(text) * STEP_SCROLL_PIXELS, 0)

/**
 * Plays part of the saved-up seconds on top of the usual pace.
 * @param savedSeconds The seconds saved up by scrolling.
 * @param elapsedSeconds The time since the last frame.
 * @returns The speed for this frame and what is left for the next.
 */
export const spendBoost = (savedSeconds: number, elapsedSeconds: number): ScrollBoost => {
  if (savedSeconds < NOTICEABLE_SECONDS) return { savedSeconds: 0, speed: 1 }
  const extraSpeed = Math.min(savedSeconds * STEP_SCROLL_EASE, STEP_SCROLL_TOP_SPEED - 1)
  return {
    savedSeconds: Math.max(savedSeconds - extraSpeed * elapsedSeconds, 0),
    speed: 1 + extraSpeed
  }
}
