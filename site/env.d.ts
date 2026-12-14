declare module '*.md' {
  import type { Doc } from './markdown'

  const doc: Doc
  export default doc
}
