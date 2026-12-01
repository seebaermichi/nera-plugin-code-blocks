// @nera-static/plugin-code-blocks — build-time highlighted code blocks.
//
// `getMetaData` rewrites every fenced block with a language in the rendered
// pages into the `div.nera-code` markup: a header bar with the file name (or
// "terminal"), a copy button and the code highlighted by the configured
// highlighter (highlight.js by default). It guards the core version while the
// assets are on: core < 4.13.0 never calls `getAssets`, which ships the default
// stylesheet and copy script to `public/_nera/`, so the build would exit 0
// with both missing.
import { assertCoreVersion } from '@nera-static/plugin-utils/guard'
import { pageLang } from '@nera-static/plugin-utils/lang'
import { assetEntries } from './src/assets.js'
import { CONFIG_FILE, loadConfig } from './src/config.js'
import { loadHighlighter } from './src/highlighters/index.js'
import { labelsFor } from './src/labels.js'
import { hasCodeBlock, rewriteHtml } from './src/rewrite-html.js'

// The config `getMetaData` read, for `getAssets` in the same build. Core calls
// the two hooks in that order, once per build, so one slot is enough.
let current = null

export async function getMetaData({ app = {}, pagesData = [] } = {}) {
    const cwd = process.cwd()
    const config = loadConfig({ cwd, app })
    if (config.assets) {
        assertCoreVersion({
            plugin: 'plugin-code-blocks',
            cwd,
            from: import.meta.url,
            hint: `Or set \`assets: false\` in ${CONFIG_FILE}.`,
        })
    }
    current = config

    const shell = new Set(config.shell_languages)
    // Loaded on the first page that needs it, so a site without code never
    // starts a highlighter (or fails on a missing optional one).
    let adapter = null
    const getAdapter = () =>
        (adapter ??= loadHighlighter(config.highlighter, config.highlighter_options, cwd))

    return Promise.all(
        pagesData.map(async (page) => {
            if (!hasCodeBlock(page.content)) return page

            const labels = labelsFor(config.labels, pageLang(page.meta, app))
            const content = await rewriteHtml(page.content, {
                adapter: await getAdapter(),
                config,
                labels,
                shell,
            })
            return content === page.content ? page : { ...page, content }
        }),
    )
}

export function getAssets({ app = {} } = {}) {
    const config = current || loadConfig({ cwd: process.cwd(), app })
    current = null
    return config.assets ? assetEntries() : []
}
