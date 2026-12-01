import { escapeHtml } from '@nera-static/plugin-utils/html'
import { normalizeConfig } from '../src/config.js'
import { labelsFor } from '../src/labels.js'

// Plugin-specific builders only; the generic helpers ($, tempDir, writeFiles,
// makeSite, buildSite, captureConsole, useSiteCwd) come from
// @nera-static/test-utils.

/** A rewrite context with the default config, overridable per key. */
export function context(adapter, { config = {}, lang = 'en' } = {}) {
    const normalized = normalizeConfig(config)
    return {
        adapter,
        config: normalized,
        labels: labelsFor(normalized.labels, lang),
        shell: new Set(normalized.shell_languages),
    }
}

/** markdown-it's markup for a fenced block (`'` as an entity, which renders the same). */
export const fence = (info, code) => {
    const escaped = escapeHtml(code)
    return info
        ? `<pre><code class="language-${info}">${escaped}\n</code></pre>\n`
        : `<pre><code>${escaped}\n</code></pre>\n`
}
