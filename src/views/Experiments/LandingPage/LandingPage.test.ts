import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest'
import { createApp } from 'vue'
import type { App } from 'vue'
import router from '@/router'
import { AI_STEPS, CI_CHECKS, CI_REQUEST, CI_STAGES, REACH_STEPS } from './config'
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

  it.each([
    { target: 'agent-base', href: 'https://github.com/cnotv/agent-base' },
    {
      target: 'the delivery workflows',
      href: 'https://github.com/cnotv/cnotv-portfolio/tree/main/.github/workflows'
    },
    {
      target: 'the Designo preview',
      href: 'https://design.cnotv.xyz/files/?share=_azGJRUaZd0vhKkjTafE-Iz6vMAe1lwjeTJS7yTgyJo'
    }
  ])('links to $target', ({ href }) => {
    expect(host.querySelector(`a[href="${href}"]`)).not.toBeNull()
  })

  it('opens the design preview in a new tab', () => {
    // Act
    const link = host.querySelector<HTMLAnchorElement>('a[href^="https://design.cnotv.xyz"]')

    // Assert
    expect([link?.target, link?.rel]).toEqual(['_blank', 'noopener'])
  })

  it('shows each side project in a silent, looping recording without controls', () => {
    // Act
    const videos = [...host.querySelectorAll('video')]

    // Assert
    expect(videos.map((video) => video.getAttribute('src'))).toEqual([
      '/previews/designo.mp4',
      '/previews/rhythm-game.mp4'
    ])
    videos.forEach((video) => {
      expect([video.muted, video.loop, video.controls, video.autoplay]).toEqual([
        true,
        true,
        false,
        true
      ])
      expect(video.getAttribute('aria-label')).toBeTruthy()
    })
  })

  it('takes a chat request or a Sentry report through design to the merge', () => {
    // Act
    const [diagram] = host.querySelectorAll('svg.flow--wide[aria-label*="Sentry report"]')
    const stages = [...diagram.querySelectorAll('.flow__stage')].map(({ textContent }) =>
      textContent?.trim()
    )

    // Assert
    expect(stages).toEqual([
      'agent-base',
      'Chat request',
      'Sentry report',
      'Start',
      'Issue',
      'Design',
      'Build',
      'Draft PR',
      'Check',
      'Ready',
      'Merge'
    ])
  })

  it('has a heading and a text for every step, whichever one is showing', () => {
    // Arrange
    const steps = [CI_REQUEST, ...CI_CHECKS, ...CI_STAGES, ...AI_STEPS].map(({ name, text }) => ({
      name,
      text
    }))

    // Act
    const played = [...host.querySelectorAll('.step-player li')].map((step) => ({
      name: step.querySelector('h3')?.textContent?.trim(),
      text: step.querySelector('p')?.textContent?.trim()
    }))

    // Assert
    expect(played).toEqual(steps)
  })

  it.each(['wide', 'narrow'])('has a stop to pick for every step in the %s diagrams', (drawing) => {
    // Act
    const stops = [...host.querySelectorAll(`.flow--${drawing}`)].map((diagram) => [
      ...new Set(
        [...diagram.querySelectorAll('g[data-state]')].map(
          (stop) => stop.matches('[role="button"]') && stop.getAttribute('aria-label')
        )
      )
    ])

    // Assert
    expect(stops).toEqual(
      [[CI_REQUEST, ...CI_CHECKS, ...CI_STAGES], AI_STEPS].map((steps) =>
        steps.map(({ name }) => name)
      )
    )
  })

  it('shows a described sample image for performance, SEO and accessibility', () => {
    // Act
    const samples = [...host.querySelectorAll('.step-list li')].map((step) => ({
      name: step.querySelector('h3')?.textContent?.trim(),
      src: step.querySelector('img')?.getAttribute('src'),
      alt: step.querySelector('img')?.getAttribute('alt')
    }))

    // Assert
    expect(samples).toEqual(REACH_STEPS.map(({ name, image }) => ({ name, ...image })))
  })

  it('styles the links in the text and in the diagram the same way', () => {
    // Act
    const links = [...host.querySelectorAll('.inline-link')].map(({ textContent }) =>
      textContent?.trim()
    )

    // Assert
    expect(links).toEqual(['View the workflows ↗', 'agent-base', 'agent-base', 'agent-base'])
  })

  it('describes both diagrams in words', () => {
    // Act
    const labels = [...host.querySelectorAll('svg[aria-label]')].map((diagram) =>
      diagram.getAttribute('aria-label')
    )

    // Assert
    expect(labels).toHaveLength(4)
    labels.forEach((label) => expect(label).toMatch(/pull request/i))
  })
})
