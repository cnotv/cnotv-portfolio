#!/usr/bin/env node
// Writes the pages into dist, because many crawlers read the HTML without running its JavaScript.
// Run after `vite build`.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

const DIST = 'dist'
// Beside the sources, so Node reads it as the kind of module package.json declares.
const OUTPUT = 'dist-ssr'

// This second build is thrown away, so its source maps don't belong in Sentry.
process.env.SENTRY_AUTH_TOKEN = ''

await build({
  logLevel: 'warn',
  build: { ssr: 'src/prerender.ts', outDir: OUTPUT, emptyOutDir: true, copyPublicDir: false }
})
const { PAGES, writePage } = await import(pathToFileURL(resolve(OUTPUT, 'prerender.js')).href)
const template = readFileSync(join(DIST, 'index.html'), 'utf8')
const documents = await Promise.all(PAGES.map((page) => writePage(template, page)))
rmSync(OUTPUT, { recursive: true })

documents.forEach((html, index) => {
  const file = join(DIST, PAGES[index].file)
  writeFileSync(file, html)
  console.log(`Wrote ${html.length} characters into ${file}`)
})
