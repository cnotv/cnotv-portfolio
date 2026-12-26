import { describe, it, expect } from 'vitest'
import { readingSeconds, stepState } from './stepPlayback'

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
