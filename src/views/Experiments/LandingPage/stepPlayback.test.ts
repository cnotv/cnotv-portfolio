import { describe, it, expect } from 'vitest'
import { readingSeconds, scrollRoom, scrollSteps, stepState } from './stepPlayback'

describe('readingSeconds', () => {
  it.each([
    { words: 4, seconds: 2.4 },
    { words: 20, seconds: 5.6 },
    { words: 40, seconds: 9.6 }
  ])('gives a text of $words words $seconds seconds', ({ words, seconds }) => {
    // Arrange
    const text = Array.from({ length: words }, () => 'word').join(' ')

    // Act
    const result = readingSeconds(text)

    // Assert
    expect(result).toBeCloseTo(seconds)
  })
})

describe('stepState', () => {
  it.each([
    { index: 0, state: 'explained' },
    { index: 1, state: 'current' },
    { index: 2, state: 'waiting' }
  ])('has step $index $state after one explained step', ({ index, state }) => {
    // Act
    const result = stepState(index, 1)

    // Assert
    expect(result).toBe(state)
  })
})

describe('scrollRoom', () => {
  it.each([
    { moment: 'at the start', position: { step: 0, seconds: 0 }, room: 216 },
    { moment: 'half way', position: { step: 1, seconds: 1 }, room: 120 },
    { moment: 'at the end', position: { step: 3, seconds: 0 }, room: 0 }
  ])('is what playing the rest by scrolling takes $moment', ({ position, room }) => {
    // Act
    const pixels = scrollRoom([3, 4, 2], position)

    // Assert
    expect(pixels).toBe(room)
  })
})

describe('scrollSteps', () => {
  const DURATIONS = [3, 4, 2]

  it.each([
    { how: 'on within the step', pixels: 24, left: 96, step: 1, seconds: 2 },
    { how: 'on to a later step', pixels: 96, left: 24, step: 2, seconds: 1 },
    { how: 'back within the step', pixels: -12, left: 132, step: 1, seconds: 0.5 },
    { how: 'back to an earlier step', pixels: -48, left: 168, step: 0, seconds: 2 },
    { how: 'back no further than the start', pixels: -1000, left: 1120, step: 0, seconds: 0 },
    { how: 'to the end once no way is left', pixels: 20, left: 0.4, step: 3, seconds: 0 },
    { how: 'to the end when it gets there first', pixels: 160, left: 60, step: 3, seconds: 0 }
  ])('goes $how', ({ pixels, left, step, seconds }) => {
    // Act
    const position = scrollSteps(DURATIONS, { step: 1, seconds: 1 }, pixels, left)

    // Assert
    expect(position.step).toBe(step)
    expect(position.seconds).toBeCloseTo(seconds)
  })

  it('goes back from the end', () => {
    // Act
    const position = scrollSteps(DURATIONS, { step: 3, seconds: 0 }, -24, 24)

    // Assert
    expect(position).toEqual({ step: 2, seconds: 1 })
  })
})
