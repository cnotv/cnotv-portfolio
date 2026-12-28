// @vitest-environment node
import { readFileSync } from 'node:fs'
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
import { STORIES } from '@/views/Stories/config'
import { PAGES, renderPage, writePage } from './prerender'

const STEPS = [CI_REQUEST, ...CI_CHECKS, ...CI_STAGES, ...AI_STEPS, ...REACH_STEPS]

describe('renderPage', () => {
  let markup: string

  beforeAll(async () => {
    markup = await renderPage('/')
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

describe('writePage', () => {
  const template = readFileSync('index.html', 'utf8')
  const [landing, stories] = PAGES

  it('writes every story into its own page, with its own head', async () => {
    // Act
    const html = await writePage(template, stories)

    // Assert
    expect(html).toContain(`<title>${stories.head.title}</title>`)
    expect(html).toContain('<link rel="canonical" href="https://cnotv.xyz/stories" />')
    expect(html).not.toContain(landing.head.description)
    expect(html.match(/<details/g)).toHaveLength(STORIES.length)
  })

  it('refuses HTML that has no place for the page', async () => {
    await expect(writePage('<html></html>', landing)).rejects.toThrow('to write / into')
  })
})
