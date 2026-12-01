import path from 'node:path'
import { describe, it, expect, beforeEach } from 'vitest'
import { captureConsole, tempDir, writeFiles } from '@nera-static/test-utils'
import { defaults, loadConfig, normalizeConfig } from '../src/config.js'

let warnings

beforeEach(() => {
    warnings = captureConsole('warn')
})

describe('normalizeConfig', () => {
    it('returns the defaults for an empty config', () => {
        expect(normalizeConfig({})).toEqual(defaults())
        expect(normalizeConfig(null)).toEqual(defaults())
        expect(warnings()).toEqual([])
    })

    it('defaults match the documented configuration', () => {
        expect(defaults()).toEqual({
            bar: 'always',
            copy_button: true,
            shell_languages: ['sh', 'bash', 'shell', 'zsh', 'console'],
            labels: {},
            assets: true,
            highlighter: 'highlight.js',
            highlighter_options: {},
        })
    })

    it('accepts valid values', () => {
        const config = normalizeConfig({
            bar: 'auto',
            copy_button: false,
            shell_languages: ['ps1', 'ps1'],
            labels: { fr: { copy: 'Copier' } },
            assets: false,
            highlighter: 'shiki',
            highlighter_options: { theme: 'nord' },
        })
        expect(config).toEqual({
            bar: 'auto',
            copy_button: false,
            shell_languages: ['ps1'],
            labels: { fr: { copy: 'Copier' } },
            assets: false,
            highlighter: 'shiki',
            highlighter_options: { theme: 'nord' },
        })
    })

    it('accepts a path as highlighter', () => {
        expect(normalizeConfig({ highlighter: './hl.js' }).highlighter).toBe('./hl.js')
        expect(normalizeConfig({ highlighter: '../x/hl.js' }).highlighter).toBe('../x/hl.js')
        expect(normalizeConfig({ highlighter: '/abs/hl.js' }).highlighter).toBe('/abs/hl.js')
    })

    it.each([
        ['bar', 'sometimes'],
        ['copy_button', 'yes'],
        ['assets', 1],
        ['shell_languages', 'bash'],
        ['labels', 'Copy'],
        ['highlighter', 'prism'],
        ['highlighter_options', []],
    ])('warns and falls back for an invalid %s', (key, value) => {
        expect(normalizeConfig({ [key]: value })[key]).toEqual(defaults()[key])
        expect(warnings()).toEqual([
            `⚠️ plugin-code-blocks: config/code-blocks.yaml: invalid ${key} ${JSON.stringify(value)}, ` +
                `using ${JSON.stringify(defaults()[key])}`,
        ])
    })

    it('treats an empty key as absent', () => {
        expect(normalizeConfig({ bar: null }).bar).toBe('always')
        expect(warnings()).toEqual([])
    })

    it('warns about unknown keys and labels', () => {
        normalizeConfig({ colour: 'red', labels: { en: { paste: 'x' }, de: 'nope' } })
        const messages = warnings().join('\n')
        expect(messages).toMatch(/config\/code-blocks\.yaml: ignoring unknown key "colour"/)
        expect(messages).toMatch(/ignoring unknown key labels\.en\."paste"/)
        expect(messages).toMatch(/ignoring labels\.de, expected a mapping/)
    })

    it.each(['constructor', 'toString'])('warns about the inherited name %s as an unknown key', (key) => {
        const config = normalizeConfig({ [key]: 'x' })
        expect(Object.hasOwn(config, key)).toBe(false)
        expect(config).toEqual(defaults())
        expect(warnings()).toEqual([`⚠️ plugin-code-blocks: config/code-blocks.yaml: ignoring unknown key "${key}"`])
    })

    it('keeps a label language named like an inherited property as plain data', () => {
        const config = normalizeConfig({ labels: { constructor: { copy: 'X', toString: 'y' } } })
        expect(config.labels).toEqual({ constructor: { copy: 'X' } })
        expect(warnings()).toEqual([
            '⚠️ plugin-code-blocks: config/code-blocks.yaml: ignoring unknown key labels.constructor."toString"',
        ])
    })

    it('warns about a label that is not text', () => {
        expect(normalizeConfig({ labels: { en: { copy: [] } } }).labels).toEqual({ en: {} })
        expect(warnings()).toEqual([
            '⚠️ plugin-code-blocks: config/code-blocks.yaml: ignoring labels.en.copy, expected text',
        ])
    })

    it('warns about a top level that is not a mapping', () => {
        expect(normalizeConfig(['x'])).toEqual(defaults())
        expect(warnings()).toContainEqual(expect.stringContaining('top level'))
    })
})

describe('loadConfig', () => {
    it('returns the defaults when the file is missing', () => {
        expect(loadConfig({ cwd: tempDir() })).toEqual(defaults())
    })

    it('reads config/code-blocks.yaml from the site root', () => {
        const root = writeFiles(tempDir(), { 'config/code-blocks.yaml': 'bar: never\nassets: false\n' })
        expect(loadConfig({ cwd: root })).toMatchObject({ bar: 'never', assets: false })
    })

    it('honours app.folders.config', () => {
        const root = writeFiles(tempDir(), { 'settings/code-blocks.yaml': 'bar: auto\n' })
        expect(loadConfig({ cwd: root, app: { folders: { config: 'settings' } } }).bar).toBe('auto')
    })

    it('reads a comment-only file as empty', () => {
        const root = writeFiles(tempDir(), { 'config/code-blocks.yaml': '# nothing yet\n' })
        expect(loadConfig({ cwd: root })).toEqual(defaults())
    })

    it('reads the shipped config file as the defaults plus labels', () => {
        const config = loadConfig({ cwd: path.resolve(import.meta.dirname, '..') })
        expect({ ...config, labels: {} }).toEqual(defaults())
        expect(config.labels.de.copy).toBe('Kopieren')
        expect(warnings()).toEqual([])
    })
})
