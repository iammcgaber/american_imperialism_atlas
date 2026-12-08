/**
 * Vite plugin for the static content in /content.
 *
 * - `import doc from '/content/interventions/x.md'` gives `{ ...frontmatter, body }`, parsed at
 *   build time, so the browser never ships a YAML parser. The app lazy-loads these per country.
 * - `virtual:atlas-index` is a small build-time index (id, title, countries, dates, types) of
 *   every intervention, so the map can shade countries without loading every file.
 * - `content/bases/*.md` load the same way, all in one lazy chunk when the bases layer is first shown.
 * - Every file's `id` must equal its file name; a missing, mismatched or duplicate id fails the
 *   build (and shows the error overlay in dev). So does any `url`/`*_url` that isn't http(s).
 *
 * Validation of the rest of the frontmatter (schema, citations) lives with the content tooling.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { parseFrontmatter } from './frontmatter.ts'
import { buildIndex, checkId, checkUrls } from './content-index.ts'

const VIRTUAL_ID = 'virtual:atlas-index'
const RESOLVED_ID = '\0' + VIRTUAL_ID

export function contentPlugin(contentDir = resolve(import.meta.dirname, '../content')): Plugin {
  const interventionsDir = join(contentDir, 'interventions')
  const basesDir = join(contentDir, 'bases')
  const isContent = (id: string) => id.startsWith(contentDir) && id.endsWith('.md')

  return {
    name: 'atlas-content',
    enforce: 'pre',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_ID) return
      const files = readdirSync(interventionsDir)
        .filter((f) => f.endsWith('.md'))
        .sort()
        .map((file) => {
          const path = join(interventionsDir, file)
          this.addWatchFile(path)
          return { file, source: readFileSync(path, 'utf8') }
        })
      return `export default ${JSON.stringify(buildIndex(files))}`
    },
    transform(code, id) {
      const path = id.split('?')[0]!
      if (!isContent(path)) return
      const { data, body } = parseFrontmatter(code)
      if (path.startsWith(interventionsDir) || path.startsWith(basesDir)) checkId(basename(path), data)
      checkUrls(basename(path), data)
      return { code: `export default ${JSON.stringify({ ...data, body })}`, map: null }
    },
    configureServer(server) {
      // Rebuild the index when content files are added, removed or edited.
      const refresh = (file: string) => {
        if (!isContent(file)) return
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.add(interventionsDir)
      server.watcher.on('add', refresh)
      server.watcher.on('unlink', refresh)
      server.watcher.on('change', refresh)
    },
  }
}
