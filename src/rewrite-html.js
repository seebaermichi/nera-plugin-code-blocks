import {
    childNodesOf, closestElement, elementsIn, getAttribute, parseFragment, replaceNode, serializeFragment,
    textContentOf,
} from '@nera-static/plugin-utils/dom'
import { parseFence } from './fence.js'
import { renderBlock } from './render-block.js'

// Only `pre > code.language-*` is processed; plain blocks and inline code
// keep markdown-it's markup, and a block inside `.nera-code` (a second run, or
// another plugin's markup) is skipped.

const isBlock = (element) => (getAttribute(element, 'class') ?? '').split(/\s+/).includes('nera-code')

/**
 * Cheap pre-check, so pages without a fenced block with a language are
 * returned as they are, without being parsed.
 *
 * @param {unknown} content
 */
export function hasCodeBlock(content) {
    return (
        typeof content === 'string' &&
        content.includes('language-') &&
        /<pre[\s>]/.test(content)
    )
}

/**
 * @param {string} content rendered page HTML
 * @param {object} context see `renderBlock`
 * @returns {Promise<string>} the rewritten HTML, or `content` itself when no
 *     block was processed
 */
export async function rewriteHtml(content, context) {
    if (!hasCodeBlock(content)) return content

    const fragment = parseFragment(content)
    const jobs = []

    for (const pre of elementsIn(fragment)) {
        if (pre.tagName !== 'pre' || closestElement(pre, isBlock)) continue

        const children = childNodesOf(pre).filter((child) => child.tagName)
        if (children.length !== 1 || children[0].tagName !== 'code') continue

        const fence = parseFence(getAttribute(children[0], 'class'))
        if (!fence) continue

        // markdown-it ends every fenced block with a newline.
        const code = textContentOf(children[0]).replace(/\n$/, '')
        jobs.push(renderBlock({ ...fence, code }, context).then((html) => [pre, html]))
    }

    if (jobs.length === 0) return content
    for (const [pre, html] of await Promise.all(jobs)) replaceNode(pre, childNodesOf(parseFragment(html)))
    return serializeFragment(fragment)
}
