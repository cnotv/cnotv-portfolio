// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest'
import {
  AI_STEPS,
  AI_TITLE,
  CI_CHECKS,
  CI_LEAD,
  CI_REQUEST,
  CI_STAGES,
  CI_TITLE,
  REACH_STEPS,
  SIDE_PROJECTS,
  SIDE_TITLE
} from '@/views/Experiments/LandingPage/config'
import { renderPage } from './prerender'

const STEPS = [CI_REQUEST, ...CI_CHECKS, ...CI_STAGES, ...AI_STEPS, ...REACH_STEPS]

describe('renderPage', () => {
  let markup: string

  beforeAll(async () => {
    markup = await renderPage()
  })

  it.each([
    { what: 'titles', texts: ['Giuseppe', CI_TITLE, AI_TITLE, SIDE_TITLE] },
    { what: 'introductions', texts: [CI_LEAD] },
    { what: 'step names', texts: STEPS.map(({ name }) => name) },
    { what: 'step explanations', texts: STEPS.map(({ text }) => text) },
    { what: 'image descriptions', texts: STEPS.map(({ image }) => `alt="${image.alt}"`) },
    { what: 'side projects', texts: SIDE_PROJECTS.map(({ text }) => text) }
  ])('has the $what without a browser', ({ texts }) => {
    // Act
    const missing = texts.filter((text) => !markup.includes(text))

    // Assert
    expect(missing).toEqual([])
  })
})
