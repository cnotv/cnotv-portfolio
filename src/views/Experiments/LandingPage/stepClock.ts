/**
 * Tells the loader of the current step, which turns until the step ends and so has no moment to go to.
 * @param animation An animation of the workflow.
 * @returns Whether it repeats without end.
 */
const isEndless = (animation: Animation): boolean =>
  animation.effect?.getTiming().iterations === Infinity

/**
 * Reads the clock of the step being explained, which is the animation of its list item.
 * @param player The workflow.
 * @returns The seconds the step has been explained for, or null when no step is.
 */
export const readStepClock = (player: HTMLElement): number | null => {
  const clock = player
    .querySelector('li[data-state="current"]')
    ?.getAnimations()
    .find((animation) => 'animationName' in animation)
  return clock ? Number(clock.currentTime ?? 0) / 1000 : null
}

/**
 * Moves the step being explained to a moment: its clock, and the line that fills up along with it.
 * @param player The workflow.
 * @param seconds The seconds since the step began.
 */
export const setStepClock = (player: HTMLElement, seconds: number): void => {
  ;[...player.querySelectorAll('[data-state="current"]')]
    .flatMap((part) => part.getAnimations({ subtree: true }))
    .filter((animation) => !isEndless(animation))
    .forEach((animation) => {
      animation.currentTime = seconds * 1000
    })
}
