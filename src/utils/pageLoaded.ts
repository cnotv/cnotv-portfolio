/**
 * Waits until the page and everything it opened with has loaded.
 * @returns A promise that resolves then, or at once when that already happened.
 */
export const pageLoaded = (): Promise<unknown> =>
  document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }))
