import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { createApp } from 'vue'
import type { App } from 'vue'
import router from '@/router'
import LandingPage from './LandingPage.vue'

const host = document.createElement('div')
let app: App

// jsdom has no WebGL, so this is also the page as a browser without it shows it.
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn()
  }))
  app = createApp(LandingPage)
  app.use(router)
  app.mount(host)
  // The graphics load after the page; a test file that ends while they still do fails the run.
  await vi.dynamicImportSettled()
})

afterAll(() => app.unmount())

describe('LandingPage', () => {
  it('has the name as its only first level heading', () => {
    // Act
    const headings = [...host.querySelectorAll('h1')].map(({ textContent }) => textContent?.trim())

    // Assert
    expect(headings).toEqual(['Giuseppe Leo'])
  })

  it('leads from the hero to the first section', () => {
    // Act
    const link = host.querySelector<HTMLAnchorElement>('.hero a')
    const target = host.querySelector(link?.getAttribute('href') ?? '')

    // Assert
    expect(target?.querySelector('h2')).not.toBeNull()
  })

  it('describes both diagrams in words', () => {
    // Act
    const labels = [...host.querySelectorAll('svg[role="img"]')].map((diagram) =>
      diagram.getAttribute('aria-label')
    )

    // Assert
    expect(labels).toHaveLength(4)
    labels.forEach((label) => expect(label).toMatch(/pull request/i))
  })

  it('links the legal notice and the privacy page', () => {
    // Act
    const paths = [...host.querySelectorAll('footer a')].map((link) => link.getAttribute('href'))

    // Assert
    expect(paths).toEqual(expect.arrayContaining(['/legal-notice', '/privacy']))
  })
})
