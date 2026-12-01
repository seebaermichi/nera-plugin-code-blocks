import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect, beforeAll } from 'vitest'
import { $ as load, buildSite, listFiles, makeSite, readPublic } from '@nera-static/test-utils'

// End to end through core's real pipeline: a throwaway site loads this repo's
// index.js as a local plugin, and core's `run()` builds it with core's own
// markdown-it, including the `getAssets` copy into public/.

const ENTRY = path.resolve(import.meta.dirname, '../index.js')

const FENCE = '```'

const POST = [
    '---',
    'title: Post',
    'layout: layout.pug',
    'lang: de',
    '---',
    'Inline `code` stays.',
    '',
    `${FENCE}markdown:pages/impressum.md`,
    '---',
    'title: Impressum',
    '---',
    'Text in **Markdown**.',
    FENCE,
    '',
    `${FENCE}bash`,
    'npm install @nera-static/plugin-code-blocks',
    FENCE,
    '',
    `${FENCE}pug`,
    'html(lang="en")',
    '  body.page',
    FENCE,
    '',
    `${FENCE}html`,
    '<p class="x">a &amp; b</p>',
    FENCE,
    '',
    FENCE,
    'plain block',
    FENCE,
    '',
].join('\n')

const site = (files = {}) => makeSite({
    plugins: { 'code-blocks': ENTRY },
    files: {
        'pages/post.md': POST,
        'pages/plain.md': '---\ntitle: Plain\nlayout: layout.pug\n---\nNo code.\n',
        ...files,
    },
})

const html = (root, rel) => load(readPublic(root, rel))

describe('a site with code blocks', () => {
    let root
    let warnings

    beforeAll(async () => {
        root = site()
        warnings = (await buildSite(root)).warnings
    }, 60_000)

    it('builds without warnings', () => {
        expect(warnings).toEqual([])
    })

    it('renders every fenced block with a language in the block markup', () => {
        const $ = html(root, 'post.html')
        expect($('.nera-code')).toHaveLength(4)
        expect($('.nera-code__title').map((_, el) => $(el).html()).get()).toEqual([
            '<b>pages/impressum.md</b> · markdown',
            'Terminal',
            'pug',
            'html',
        ])
        expect($('button.nera-code__copy').first().text()).toBe('Kopieren')
    })

    it('keeps the source text of every block', () => {
        const $ = html(root, 'post.html')
        expect($('.nera-code code').map((_, el) => $(el).text()).get()).toEqual([
            '---\ntitle: Impressum\n---\nText in **Markdown**.',
            'npm install @nera-static/plugin-code-blocks',
            'html(lang="en")\n  body.page',
            '<p class="x">a &amp; b</p>',
        ])
    })

    it('highlights Markdown frontmatter, shell commands and Pug', () => {
        const $ = html(root, 'post.html')
        expect($('.language-markdown .hljs-attr').text()).toBe('title:')
        expect($('.nera-code--shell .nera-code__line .hljs-built_in').text()).toBe('npm')
        expect($('.language-pug .hljs-selector-class').text()).toBe('.page')
    })

    it('leaves plain blocks and inline code alone', () => {
        const $ = html(root, 'post.html')
        expect($('main > pre > code').text()).toBe('plain block\n')
        expect($('p code').text()).toBe('code')
    })

    it('copies the stylesheet and script to public/_nera/', () => {
        expect(listFiles(path.join(root, 'public', '_nera'))).toEqual(['code-blocks.css', 'code-blocks.js'])
        expect(readPublic(root, '_nera/code-blocks.css')).toContain('.nera-code__bar')
    })
})

describe('a site with assets: false', () => {
    let root

    beforeAll(async () => {
        root = site({ 'config/code-blocks.yaml': 'assets: false\nbar: auto\n' })
        await buildSite(root)
    }, 60_000)

    it('gets no files in public/_nera/', () => {
        expect(fs.existsSync(path.join(root, 'public', '_nera'))).toBe(false)
    })

    it('still renders the blocks with the configured bar', () => {
        const $ = html(root, 'post.html')
        expect($('.nera-code')).toHaveLength(4)
        expect($('.nera-code__bar')).toHaveLength(2)
    })
})
