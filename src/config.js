// The plugin's config: config/code-blocks.yaml in the site, every key
// optional. The readers of @nera-static/plugin-utils/config merge the file over
// defaults() key by key and warn about an unknown key or a bad value, which then
// keeps its default rather than failing the build.
import { createConfigReader, loadPluginConfig } from '@nera-static/plugin-utils/config'
import { createLogger } from '@nera-static/plugin-utils/log'
import { isPlainObject } from '@nera-static/plugin-utils/values'

/** The config file's name in the site's config folder, without `.yaml`. */
export const CONFIG_NAME = 'code-blocks'

/** The config file as the site owner knows it, the prefix of every config warning. */
export const CONFIG_FILE = `config/${CONFIG_NAME}.yaml`

export const BARS = ['always', 'auto', 'never']
export const BUILTIN_HIGHLIGHTERS = ['highlight.js', 'shiki', 'none']
export const LABEL_KEYS = ['copy', 'copied', 'terminal']

const log = createLogger('plugin-code-blocks')

const DEFAULTS = Object.freeze({
    bar: 'always',
    copy_button: true,
    shell_languages: ['sh', 'bash', 'shell', 'zsh', 'console'],
    labels: {},
    assets: true,
    highlighter: 'highlight.js',
    highlighter_options: {},
})

const isPath = (value) => /^(\.{1,2}\/|\/)/.test(value) || /^[A-Za-z]:[\\/]/.test(value)

// `labels.<lang>.<key>`: a mapping of languages, each a mapping of the known
// label keys to text. A bad entry is dropped with its own warning; the rest of
// the map stays.
function readLabels(value, current, reader) {
    if (!isPlainObject(value)) return reader.bad('labels', value, current)

    const labels = {}
    for (const [lang, set] of Object.entries(value)) {
        if (!isPlainObject(set)) {
            reader.ignore(`labels.${lang}`, 'a mapping')
            continue
        }
        labels[lang] = {}
        for (const [key, text] of Object.entries(set)) {
            if (!LABEL_KEYS.includes(key)) {
                reader.unknown(`labels.${lang}.`, key)
            } else if (typeof text !== 'string' && typeof text !== 'number') {
                reader.ignore(`labels.${lang}.${key}`, 'text')
            } else {
                labels[lang][key] = String(text)
            }
        }
    }
    return labels
}

const readBoolean = (key) => (value, current, reader) =>
    typeof value === 'boolean' ? value : reader.bad(key, value, current)

const READERS = {
    bar: (value, current, reader) => (BARS.includes(value) ? value : reader.bad('bar', value, current)),
    copy_button: readBoolean('copy_button'),
    assets: readBoolean('assets'),
    shell_languages: (value, current, reader) =>
        Array.isArray(value) && value.every((lang) => typeof lang === 'string' && lang !== '')
            ? [...new Set(value)]
            : reader.bad('shell_languages', value, current),
    labels: readLabels,
    highlighter: (value, current, reader) =>
        typeof value === 'string' && (BUILTIN_HIGHLIGHTERS.includes(value) || isPath(value))
            ? value
            : reader.bad('highlighter', value, current),
    highlighter_options: (value, current, reader) =>
        isPlainObject(value) ? value : reader.bad('highlighter_options', value, current),
}

/** The full default config, a fresh copy on every call. */
export function defaults() {
    return structuredClone(DEFAULTS)
}

/**
 * The config from a parsed config/code-blocks.yaml: defaults() with every
 * valid key of `raw` over it. Pure apart from warnings; `normalizeConfig({})`
 * is the full default config.
 *
 * @param {unknown} raw the parsed file (`{}` when it is missing)
 * @returns {object} complete, validated config
 */
export function normalizeConfig(raw) {
    const reader = createConfigReader({ file: CONFIG_FILE, defaults: DEFAULTS, readers: READERS, warn: log.warn })
    return reader.normalize(raw)
}

/**
 * The site's config: config/code-blocks.yaml below `cwd`, in
 * `app.folders.config` when the site moved its config folder. Called inside
 * the hooks, not at module scope, so each build (and each test) sees the
 * current file.
 *
 * @param {{ cwd?: string, app?: object }} [options]
 * @returns {ReturnType<typeof normalizeConfig>}
 */
export function loadConfig({ cwd = process.cwd(), app } = {}) {
    return normalizeConfig(loadPluginConfig(CONFIG_NAME, { cwd, app }))
}
