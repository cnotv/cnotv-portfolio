import { describe, it, expect } from 'vitest'
import { STORIES } from './config'
import { getEvidenceLabel } from './evidenceLabel'
import { findStories, listCategories } from './storyCategories'
import type { CareerStory } from './types'

const createStory = (id: string, categories: string[]): CareerStory => ({
  id,
  title: '',
  organisation: 'Acme',
  categories,
  summary: '',
  situation: '',
  task: '',
  action: '',
  result: '',
  evidence: [],
  epics: []
})

const SAMPLES = [createStory('pipeline', ['Testing', 'CI/CD']), createStory('letters', ['Testing'])]

describe('listCategories', () => {
  it('lists every category once, in alphabetical order', () => {
    expect(listCategories(SAMPLES)).toEqual([
      { name: 'CI/CD', slug: 'ci-cd' },
      { name: 'Testing', slug: 'testing' }
    ])
  })
})

describe('findStories', () => {
  it.each([
    { slug: 'ci-cd', ids: ['pipeline'] },
    { slug: 'testing', ids: ['pipeline', 'letters'] },
    { slug: '', ids: ['pipeline', 'letters'] },
    { slug: 'unknown', ids: ['pipeline', 'letters'] }
  ])('finds $ids for "$slug"', ({ slug, ids }) => {
    expect(findStories(SAMPLES, slug).map(({ id }) => id)).toEqual(ids)
  })
})

describe('getEvidenceLabel', () => {
  it.each([
    { url: 'https://github.com/a/b/pull/12', label: 'Pull request #12' },
    { url: 'https://strudel.cnotv.xyz', label: 'strudel.cnotv.xyz' }
  ])('calls $url "$label"', ({ url, label }) => {
    expect(getEvidenceLabel(url)).toBe(label)
  })
})

describe('STORIES', () => {
  it.each([
    { what: 'story', ids: STORIES.map(({ id }) => id) },
    { what: 'category', ids: listCategories(STORIES).map(({ slug }) => slug) }
  ])('tells every $what apart', ({ ids }) => {
    expect(new Set(ids).size).toBe(ids.length)
  })
})
