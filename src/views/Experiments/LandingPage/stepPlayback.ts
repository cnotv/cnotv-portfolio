import { STEP_SETTLE_SECONDS, STEP_WORDS_PER_SECOND } from './config'
import type { StepState } from './types'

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
