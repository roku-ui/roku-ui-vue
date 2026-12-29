import jannchie from '@jannchie/eslint-config'

export default jannchie({
  ignores: ['**/dist', 'packages/vue/manifest.json', 'packages/vue/docs/**/*.md', 'packages/vue/skill/**/*.md', '**/README.md', 'packages/vue/llms.txt', 'site/home.md'],
  // Its rules came on with pnpm-workspace.yaml: they want catalogs and install settings of their own.
  pnpm: false,
})
