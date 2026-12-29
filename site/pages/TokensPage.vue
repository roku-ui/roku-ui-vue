<script setup lang="ts">
// The tokens, from manifest.json, each shown with the value it has in the
// scheme that is on. A press copies the token as a var() reference.
import { useScheme, useToast } from '@roku-ui/vue'
import { computed } from 'vue'
import { tokens as listed } from '../../packages/vue/manifest.json'
import { tokenGroupId } from '../nav'
import SitePage from '../SitePage.vue'

interface Token {
  name: string
  group: string
  description: string
  dark: string
  light?: string
}

const colourGroups = new Set(['Surfaces', 'Roles', 'Lines', 'Text', 'Accent', 'Status', 'Charts'])
const tokens: Token[] = listed

const { scheme } = useScheme()
const toast = useToast()

const groups = computed(() => {
  const names = [...new Set(tokens.map(token => token.group))]
  return names.map(name => ({
    name,
    swatches: colourGroups.has(name),
    tokens: tokens.filter(token => token.group === name),
  }))
})

const headings = computed(() => groups.value.map(group => ({ id: tokenGroupId(group.name), text: group.name, level: 2 })))

function value(token: Token): string {
  return scheme.value === 'light' ? (token.light ?? token.dark) : token.dark
}

async function copy(token: Token): Promise<void> {
  const text = `var(${token.name})`
  try {
    await navigator.clipboard.writeText(text)
    toast.show({ message: `Copied ${text}`, key: 'copy' })
  }
  catch {
    toast.show({ message: 'Could not copy', tone: 'danger', key: 'copy' })
  }
}

document.title = 'Tokens · Roku UI'
</script>

<template>
  <SitePage
    title="Tokens"
    file="reference/tokens.md"
    :headings="headings"
  >
    <article class="prose">
      <p>
        Every token is a CSS custom property on <code>:root</code>. Dark is the default; the light value applies under
        <code>&lt;html data-scheme="light"&gt;</code>. The values below are those of the scheme that is on.
        Press a token to copy it.
      </p>
    </article>
    <section
      v-for="(group, index) in groups"
      :key="group.name"
      class="section"
    >
      <div class="section-head">
        <h2
          :id="headings[index]!.id"
          class="section-title"
        >
          {{ group.name }}
        </h2>
      </div>
      <ul class="list">
        <li
          v-for="token in group.tokens"
          :key="token.name"
        >
          <button
            type="button"
            class="list-row token"
            @click="copy(token)"
          >
            <span
              v-if="group.swatches"
              class="token__swatch"
              :style="{ background: `var(${token.name})` }"
            />
            <span class="list-row__main">
              <span class="list-row__title token__name">{{ token.name }}</span>
              <span
                v-if="token.description"
                class="list-row__sub"
              >{{ token.description }}</span>
            </span>
            <span class="list-row__meta token__value">{{ value(token) }}</span>
          </button>
        </li>
      </ul>
    </section>
  </SitePage>
</template>
