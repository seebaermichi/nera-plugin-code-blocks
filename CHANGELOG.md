# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.1] - 2027-01-01

### Changed

-   The HTML is read and written with `parse5`, through `@nera-static/plugin-utils/dom` (`^1.20.0`), instead of `cheerio`, whose current release depends on a vulnerable `domutils`. The output is unchanged, except that `<` and `>` in attribute values are written as `&lt;` and `&gt;`, which browsers read the same way.

## [2.0.0] - 2026-12-01

### Removed

-   **BREAKING**: the `nera-code-blocks` binary (`npx nera-code-blocks`, `bin/publish-config.js`) and the `publish-config` script. `nera add code-blocks` copies `config/code-blocks.yaml` into a site, and the package still ships the file to copy by hand.
-   **BREAKING**: `ASSET_FILES` is no longer exported from the package entry, which now exports only the hooks (`getMetaData`, `getAssets`). Core never read it; the shipped files and their paths `public/_nera/code-blocks.{css,js}` are unchanged.

### Changed

-   Requires Node.js 22.12.0 or later (was 20.18.1), the floor `@nera-static/core` already documents.
-   Config reading, warnings, the core version check, HTML escaping, the page language and the lookup of extra highlight.js grammars in the site come from `@nera-static/plugin-utils` (`^1.8.0`, was `^1.6.1`), the helpers every Nera plugin shares. The rendered pages are byte-identical.
-   The error on a core older than 4.13.0 reads ``plugin-code-blocks: @nera-static/core <version> is too old; it needs >= 4.13.0 (the getAssets hook). Update with … Or set `assets: false` in config/code-blocks.yaml.`` (was `… the default stylesheet and copy script need >= 4.13.0 …`). It still applies only while `assets` is on.
-   An unknown label key warns `config/code-blocks.yaml: ignoring unknown key labels.<lang>."<key>"` (was `ignoring unknown label labels.<lang>.<key>`), like every other unknown key.
-   README in the outline every Nera plugin shares: Usage, the markup under Generated Output, Contributing; installation through `nera add code-blocks`.

### Fixed

-   `constructor:` or `toString:` (a key every JavaScript object inherits) in `config/code-blocks.yaml` now warns as an unknown key and is ignored, at the top level and under `labels.<lang>`.
-   A `lang` with surrounding spaces (`lang: ' de '`, in the page or in `config/app.yaml`) is trimmed, so the page gets that language's labels instead of English; a blank page `lang` (`lang: ' '`) counts as none and falls back to `lang` from `config/app.yaml`.

### Migration from v1.x

Copy the documented config with `nera add` instead of the removed binary:

```bash
# before
npx nera-code-blocks
# after
nera add code-blocks
```

`nera add` keeps an existing `config/code-blocks.yaml`; to start over, delete it first (or copy `node_modules/@nera-static/plugin-code-blocks/config/code-blocks.yaml` by hand). Code that imported `ASSET_FILES` from `@nera-static/plugin-code-blocks` uses the fixed paths `_nera/code-blocks.css` and `_nera/code-blocks.js` instead. Sites on Node.js 20 update to 22.12.0 or later.

## [1.2.1] - 2026-10-11

### Changed

-   README shows the Test workflow and npm version badges under the title, like every other Nera package.

## [1.2.0] - 2026-10-10

### Added

-   `--nera-code-button-radius` (default `4px`) sets the copy button's corners in the default stylesheet, so a site with a square design maps one more property instead of overriding the rule. The default output is unchanged.

## [1.1.0] - 2026-10-10

### Added

-   The bar carries `data-search-ignore`, so `@nera-static/plugin-search` 2.2.0 and later leaves the file name and the "Copy" label out of its index and excerpts. With an older plugin-search the labels are still indexed, as before.

### Removed

-   README: the "Search excerpts include the bar text" known limitation; the Markup section shows the new attribute.

## [1.0.1] - 2026-10-10

### Changed

-   README: a "Known limitations" section (no spaces in file names, bar labels in plugin-search excerpts, no line numbers yet).

## [1.0.0] - 2026-10-10

### Added

-   First release. Requires `@nera-static/core` 4.13.0 or later for the default stylesheet and copy script (the `getAssets` hook).
-   Build-time highlighting of fenced code blocks with a language, rendered as `div.nera-code` with a header bar (`nera-code__bar`, `nera-code__title`), a copy button (`nera-code__copy`, hidden until the script can copy) and a keyboard-focusable `pre.nera-code__pre`.
-   Fence syntax `lang:path/to/file` for a file name in the bar, split on the first colon.
-   Shell blocks (`shell_languages`, default `sh`, `bash`, `shell`, `zsh`, `console`): one `span.nera-code__line` per line, the prompt from CSS so it is never copied.
-   YAML frontmatter in `markdown`/`md` blocks is highlighted as YAML.
-   Highlighters: `highlight.js` (default, with Pug from `@nera-static/highlightjs-pug`, extra grammars via `highlighter_options.languages`), `shiki` (optional peer dependency), `none`, or a site's own adapter module.
-   `config/code-blocks.yaml` with `bar`, `copy_button`, `shell_languages`, `labels`, `assets`, `highlighter` and `highlighter_options`; built-in English and German labels, picked by `meta.lang` or `app.lang`.
-   Default stylesheet and copy script, copied to `public/_nera/code-blocks.css` and `public/_nera/code-blocks.js` through `getAssets` (`assets: false` turns it off), themed by `--nera-code-*` custom properties.
-   `npx nera-code-blocks` publishes the documented config into a site.
-   A clear error on `@nera-static/core` older than 4.13.0 while `assets` is on.
