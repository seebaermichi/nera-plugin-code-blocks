import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { describe, it, expect, vi } from 'vitest'
import { contrast } from '@nera-static/test-utils'

const ROOT = path.resolve(import.meta.dirname, '..')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf-8')

const css = read('assets/nera-code.css')
const script = read('assets/nera-code.js')

// The stylesheet writes colors in nera-stan's short form (`#fff`) where it can.
const HEX = '#(?:[0-9a-f]{3}){1,2}'
const longHex = (hex) => hex.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3')

describe('default stylesheet', () => {
    it('uses only --nera-code-* custom properties with fallbacks for colors', () => {
        const colors = [...css.matchAll(/(?:^|[\s;{])(?:color|background|border(?:-color)?|outline)\s*:\s*([^;]+);/g)]
            .map((m) => m[1])
            .filter((value) => /#[0-9a-f]{3,6}/i.test(value))
        expect(colors.length).toBeGreaterThan(0)
        for (const value of colors) expect(value).toMatch(new RegExp(`var\\(--nera-code-[a-z-]+, ${HEX}\\)`, 'i'))
    })

    it('gives every default text color 4.5:1 on the default background', () => {
        const background = longHex(new RegExp(`--nera-code-bg, (${HEX})`, 'i').exec(css)[1])
        const textColor = new RegExp(`(?:^|[\\s;{])color: var\\(--nera-code-[a-z-]+, (${HEX})\\)`, 'gi')
        const textColors = new Set([...css.matchAll(textColor)].map((m) => longHex(m[1])))
        expect(textColors.size).toBeGreaterThan(3)
        for (const color of textColors) {
            expect(contrast(color, background), color).toBeGreaterThanOrEqual(4.5)
        }
    })

    it('documents every --nera-code-* custom property in the README theming table', () => {
        const readme = read('README.md')
        const properties = new Set([...css.matchAll(/var\((--nera-code-[a-z-]+)/g)].map((m) => m[1]))
        expect(properties.has('--nera-code-button-radius')).toBe(true)
        for (const property of properties) expect(readme, property).toContain(`| \`${property}\` |`)
    })

    it('makes the shell prompt generated content', () => {
        const rule = /\.nera-code\.nera-code--shell \.nera-code__line::before \{\s*([^}]*)\}/.exec(css)
        expect(rule?.[1]).toMatch(/^content: var\(--nera-code-prompt, '\$ '\);/)
    })

    it('colors the Pug grammar scopes', () => {
        const scopes = [
            'selector-class', 'selector-id', 'title.function_', 'subst', 'operator',
            'params', 'property', 'title.class_', 'regexp',
        ]
        for (const scope of scopes) expect(css).toContain(`.nera-code .hljs-${scope}`)
    })
})

// A minimal DOM, enough for the copy script.
function makeButton({ done = 'Copied' } = {}) {
    const listeners = {}
    const code = { textContent: 'npm install' }
    const button = {
        hidden: true,
        textContent: 'Copy',
        dataset: { done },
        closest: (sel) => (sel === '.nera-code' ? { querySelector: () => code } : null),
        addEventListener: (type, fn) => (listeners[type] = fn),
        click: () => listeners.click(),
    }
    return button
}

function runScript({ clipboard, buttons }) {
    const document = {
        readyState: 'complete',
        querySelectorAll: () => buttons,
        addEventListener: vi.fn(),
    }
    vm.runInNewContext(script, { navigator: { clipboard }, document, setTimeout, clearTimeout })
}

describe('copy script', () => {
    it('leaves the buttons hidden without a clipboard', () => {
        const button = makeButton()
        runScript({ clipboard: undefined, buttons: [button] })
        expect(button.hidden).toBe(true)
    })

    it('shows the button and copies the code text', async () => {
        const writeText = vi.fn(() => Promise.resolve())
        const button = makeButton({ done: 'Kopiert' })
        runScript({ clipboard: { writeText }, buttons: [button] })
        expect(button.hidden).toBe(false)

        button.click()
        await Promise.resolve()
        expect(writeText).toHaveBeenCalledWith('npm install')
        expect(button.textContent).toBe('Kopiert')
    })

    it('binds a button only once when the script runs twice', () => {
        const writeText = vi.fn(() => Promise.resolve())
        const button = makeButton()
        const add = vi.spyOn(button, 'addEventListener')
        runScript({ clipboard: { writeText }, buttons: [button] })
        runScript({ clipboard: { writeText }, buttons: [button] })
        expect(add).toHaveBeenCalledTimes(1)
    })
})
