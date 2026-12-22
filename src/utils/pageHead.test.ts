import { describe, it, expect, beforeEach } from 'vitest'
import { updatePageHead } from './pageHead'

describe('updatePageHead', () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <title>Old</title>
      <meta name="description" content="Old" />
      <link rel="canonical" href="https://cnotv.xyz/" />
      <meta property="og:title" content="Old" />
      <meta property="og:description" content="Old" />
      <meta property="og:url" content="https://cnotv.xyz/" />`
  })

  it('gives each page its own title, description and address', () => {
    // Act
    updatePageHead({ title: 'Privacy', description: 'What is stored.', path: '/privacy' })

    // Assert
    const read = (selector: string, attribute: string) =>
      document.head.querySelector(selector)?.getAttribute(attribute)
    expect(document.title).toBe('Privacy')
    expect(read('meta[name="description"]', 'content')).toBe('What is stored.')
    expect(read('link[rel="canonical"]', 'href')).toBe('https://cnotv.xyz/privacy')
    expect(read('meta[property="og:title"]', 'content')).toBe('Privacy')
    expect(read('meta[property="og:description"]', 'content')).toBe('What is stored.')
    expect(read('meta[property="og:url"]', 'content')).toBe('https://cnotv.xyz/privacy')
  })
})
