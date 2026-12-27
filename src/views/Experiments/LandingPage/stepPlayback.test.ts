import { describe, it, expect } from 'vitest'
import { readingSeconds, saveScroll, scrollRoom, spendBoost, stepState } from './stepPlayback'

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

describe('saveScroll', () => {
  it.each([
    { how: 'adds a second for every 12 pixels down', saved: 1, pixels: 24, result: 3 },
    { how: 'ignores scrolling up', saved: 1, pixels: -50, result: 1 }
  ])('$how', ({ saved, pixels, result }) => {
    // Act
    const savedSeconds = saveScroll(saved, pixels)

    // Assert
    expect(savedSeconds).toBe(result)
  })
})

describe('scrollRoom', () => {
  it('is as long as playing every step by scrolling takes', () => {
    // Arrange
    const texts = ['one two three four', 'one two three four']

    // Act
    const room = scrollRoom(texts)

    // Assert
    expect(saveScroll(0, room)).toBeCloseTo(4.8)
  })
})

describe('spendBoost', () => {
  it.each([
    { moment: 'at top speed while much is saved', saved: 10, speed: 10, left: 9.1 },
    { moment: 'slower as it runs out', saved: 1, speed: 3, left: 0.8 },
    { moment: 'at the usual speed once nothing noticeable is left', saved: 0.01, speed: 1, left: 0 }
  ])('plays $moment', ({ saved, speed, left }) => {
    // Act
    const boost = spendBoost(saved, 0.1)

    // Assert
    expect(boost.speed).toBeCloseTo(speed)
    expect(boost.savedSeconds).toBeCloseTo(left)
  })
})
