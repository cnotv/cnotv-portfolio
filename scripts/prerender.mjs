#!/usr/bin/env node
// Writes the page into dist/index.html, because many crawlers read the HTML without running its
// JavaScript. Run after `vite build`.
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

const PAGE = 'dist/index.html'
const EMPTY_APP = '<div id="app"></div>'
// Beside the sources, so Node reads it as the kind of module package.json declares.
const OUTPUT = 'dist-ssr'

// This second build is thrown away, so its source maps don't belong in Sentry.
process.env.SENTRY_AUTH_TOKEN = ''

await build({
  logLevel: 'warn',
  build: { ssr: 'src/prerender.ts', outDir: OUTPUT, emptyOutDir: true, copyPublicDir: false }
})
const { renderPage } = await import(pathToFileURL(resolve(OUTPUT, 'prerender.js')).href)
const markup = await renderPage()
rmSync(OUTPUT, { recursive: true })

const page = readFileSync(PAGE, 'utf8')
if (!page.includes(EMPTY_APP)) throw new Error(`${PAGE} has no ${EMPTY_APP} to write the page into`)
// A function, because a plain replacement would read the dollar signs of the markup as patterns.
writeFileSync(
  PAGE,
  page.replace(EMPTY_APP, () => `<div id="app">${markup}</div>`)
)
console.log(`Wrote ${markup.length} characters of the page into ${PAGE}`)
