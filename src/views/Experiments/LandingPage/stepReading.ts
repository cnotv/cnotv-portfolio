import { STEP_SETTLE_SECONDS, STEP_WORDS_PER_SECOND } from './config'

/**
 * How long an explanation stays before the next one takes its place.
 * @param text The explanation.
 * @returns Seconds to notice the text and read it at a calm pace.
 */
export const readingSeconds = (text: string): number =>
  STEP_SETTLE_SECONDS + text.trim().split(/\s+/).length / STEP_WORDS_PER_SECOND
