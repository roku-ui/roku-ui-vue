// Puts what packages/css has built (the stylesheets and the UnoCSS preset) in
// dist, so an app installs this package alone. It is copied, not a dependency:
// a `workspace:` range in package.json would be published as written.
import { cpSync } from 'node:fs'

cpSync(new URL('../../css/dist/', import.meta.url), new URL('../dist/', import.meta.url), { recursive: true })
