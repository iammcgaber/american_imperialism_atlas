/**
 * Vite plugin for the static content in /content.
 *
 * - `import doc from '/content/interventions/x.md'` gives `{ ...frontmatter, body }`, parsed at
 *   build time, so the browser never ships a YAML parser. The app lazy-loads these per country.
 * - `virtual:atlas-index` is a small build-time index (id, title, countries, dates, types) of
 *   every intervention, so the map can shade countries without loading every file.
 *
 * Validation of the frontmatter (schema, citations) lives with the content tooling, not here.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { parseFrontmatter } from './frontmatter.ts'

const VIRTUAL_ID = 'virtual:atlas-index'
const RESOLVED_ID = '\0' + VIRTUAL_ID
const INDEX_FIELDS = ['id', 'title', 'countries', 'start', 'end', 'types'] as const

export function contentPlugin(contentDir = resolve(import.meta.dirname, '../content')): Plugin {
  const interventionsDir = join(contentDir, 'interventions')
  const isContent = (id: string) => id.startsWith(contentDir) && id.endsWith('.md')

  return {
    name: 'atlas-content',
    enforce: 'pre',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined
    },
    load(id) {
      if (id !== RESOLVED_ID) return
      const files = readdirSync(interventionsDir).filter((f) => f.endsWith('.md'))
      const index = files.map((file) => {
        const path = join(interventionsDir, file)
        this.addWatchFile(path)
        const { data } = parseFrontmatter(readFileSync(path, 'utf8'))
        const entry: Record<string, unknown> = { id: data.id ?? file.replace(/\.md$/, '') }
        for (const key of INDEX_FIELDS) if (key !== 'id' && data[key] !== undefined) entry[key] = data[key]
        return entry
      })
      return `export default ${JSON.stringify(index)}`
    },
    transform(code, id) {
      const path = id.split('?')[0]!
      if (!isContent(path)) return
      const { data, body } = parseFrontmatter(code)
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
