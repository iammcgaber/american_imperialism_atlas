/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** PrimeUI license key for PrimeVue 5. Optional; see README. */
  readonly VITE_PRIMEUI_LICENSE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module 'virtual:atlas-index' {
  import type { InterventionIndexEntry } from '@/data/types'
  const index: InterventionIndexEntry[]
  export default index
}

declare module '*.md' {
  import type { InterventionDocument } from '@/data/types'
  const doc: InterventionDocument
  export default doc
}
