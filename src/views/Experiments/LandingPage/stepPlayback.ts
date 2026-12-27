import { STEP_SCROLL_PIXELS, STEP_SETTLE_SECONDS, STEP_WORDS_PER_SECOND } from './config'
import type { StepPosition, StepState } from './types'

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

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0)

/**
 * How far the page scrolls to play what is left of a workflow.
 * @param durations The seconds each step is explained for.
 * @param position How far the workflow has played.
 * @returns The distance in pixels.
 */
export const scrollRoom = (durations: number[], { step, seconds }: StepPosition): number =>
  Math.max(sum(durations.slice(step)) - seconds, 0) * STEP_SCROLL_PIXELS

/**
 * Moves a workflow by what the page scrolled along it.
 * @param durations The seconds each step is explained for.
 * @param position How far the workflow has played.
 * @param pixels How far the page scrolled; up is negative.
 * @param pixelsLeft How far it can still scroll before the workflow is let go.
 * @returns Where that leaves the workflow. With no pixels left it is at its end, also when it played
 * on by itself in the meantime.
 */
export const scrollSteps = (
  durations: number[],
  position: StepPosition,
  pixels: number,
  pixelsLeft: number
): StepPosition => {
  const finished = { step: durations.length, seconds: 0 }
  // The browser rounds the end of the scrolling to its own pixels.
  if (pixels > 0 && pixelsLeft < 1) return finished
  const played = sum(durations.slice(0, position.step)) + position.seconds
  const target = Math.max(played + pixels / STEP_SCROLL_PIXELS, 0)
  const step = durations.findIndex((_, index) => target < sum(durations.slice(0, index + 1)))
  return step < 0 ? finished : { step, seconds: target - sum(durations.slice(0, step)) }
}
