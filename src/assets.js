// The default stylesheet and copy script the plugin ships, and where core
// copies them in `public/` through `getAssets`.
import path from 'node:path'

const ASSETS = path.join(import.meta.dirname, '..', 'assets')

/** Each shipped file in `assets/` and its path below `public/`. */
export const ASSET_FILES = [
    { file: 'nera-code.css', to: '_nera/code-blocks.css' },
    { file: 'nera-code.js', to: '_nera/code-blocks.js' },
]

/**
 * The `getAssets` entries for the shipped files: absolute `from`, `to`
 * relative to `public/`.
 *
 * @returns {{ from: string, to: string }[]}
 */
export function assetEntries() {
    return ASSET_FILES.map(({ file, to }) => ({ from: path.join(ASSETS, file), to }))
}
