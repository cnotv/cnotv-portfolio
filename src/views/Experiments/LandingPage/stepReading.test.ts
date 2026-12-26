import { describe, it, expect } from 'vitest'
import { readingSeconds } from './stepReading'

describe('readingSeconds', () => {
  it.each([
    { words: 4, seconds: 3 },
    { words: 20, seconds: 7 },
    { words: 40, seconds: 12 }
  ])('gives a text of $words words $seconds seconds', ({ words, seconds }) => {
    // Arrange
    const text = Array.from({ length: words }, () => 'word').join(' ')

    // Act
    const result = readingSeconds(text)

    // Assert
    expect(result).toBe(seconds)
  })
})
