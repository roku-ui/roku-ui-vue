// Loads the built package the way an app does: in Node, through the paths
// package.json exports. The tests run on the source, where Vite resolves
// everything; this catches what only the built files get wrong (an import Node
// refuses, a file missing from dist).
//
//   pnpm build && pnpm smoke
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createGenerator, presetWind4 } from "unocss";

const root = new URL("../", import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));

// Every exported path is a file that was built.
for (const [name, target] of Object.entries(pkg.exports)) {
  for (const file of typeof target === "string" ? [target] : Object.values(target)) {
    assert.ok(
      existsSync(new URL(file, root)),
      `exports["${name}"] points at ${file}, which is not there`,
    );
  }
}

// The components and composables load without a DOM.
const library = await import(new URL(pkg.exports["."].import, root).href);
for (const name of ["RDialog", "RComposer", "useScheme", "schemeScript", "useToast"]) {
  assert.ok(name in library, `${name} is not exported`);
}

// The preset draws an icon of each collection and a colour named after a token.
const { presetRoku } = await import(new URL(pkg.exports["./uno"].import, root).href);
const uno = await createGenerator({ presets: [presetRoku(), presetWind4()] });
const { css } = await uno.generate("i-jannchie-search i-jannchie-fill-info bg-surface-2", {
  preflights: false,
});
assert.match(css, /\.i-jannchie-search\{[^}]*mask/, "i-jannchie-search drew nothing");
assert.match(css, /\.i-jannchie-fill-info\{[^}]*mask/, "i-jannchie-fill-info drew nothing");
assert.ok(css.includes("var(--surface-2)"), "bg-surface-2 does not read the token");

// The stylesheets put the reset in roku.reset, the classes and the element
// defaults in roku, and leave the tokens outside any layer (they must replace
// the preset's theme variables, which are outside one too).
function stylesheet(name) {
  return readFileSync(new URL(pkg.exports[`./${name}`], root), "utf8");
}

/** The top-level blocks of a stylesheet: `@layer <name>` or `unlayered`, with their text. */
function blocks(css) {
  const found = [];
  let start = 0;
  let depth = 0;
  const text = css.replaceAll(/\/\*[\s\S]*?\*\//g, (comment) => " ".repeat(comment.length));
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === ";" && depth === 0) {
      start = index + 1; // a statement such as `@layer roku.reset;`
    } else if (char === "{") {
      depth++;
    } else if (char === "}" && --depth === 0) {
      const head = text.slice(start, text.indexOf("{", start)).trim();
      found.push({
        layer: head.startsWith("@layer") ? head.slice(7).trim() : "unlayered",
        css: css.slice(start, index + 1),
      });
      start = index + 1;
    }
  }
  return found;
}

function inLayer(css, layer) {
  return blocks(css)
    .filter((block) => block.layer === layer)
    .map((block) => block.css)
    .join("\n");
}

const components = stylesheet("components.css");
assert.deepEqual(
  blocks(components).map((block) => block.layer),
  ["roku"],
  "components.css is not one @layer roku block",
);
assert.match(
  inLayer(components, "roku"),
  /^textarea\.input \{/m,
  "textarea.input is not in the layer roku",
);

const tokens = stylesheet("tokens.css");
assert.match(
  inLayer(tokens, "unlayered"),
  /^:root \{[^}]*--font-sans:/m,
  "the tokens are not outside the layer",
);
assert.match(
  inLayer(tokens, "roku"),
  /^:focus-visible \{/m,
  "the element defaults are not in the layer roku",
);
assert.match(
  inLayer(tokens, "roku"),
  /transition: none !important/,
  "the scheme switch rule is not in the layer roku",
);

const reset = stylesheet("reset.css");
assert.deepEqual(
  blocks(reset).map((block) => block.layer),
  ["roku.reset"],
  "reset.css is not one @layer roku.reset block",
);

const style = stylesheet("style.css");
assert.deepEqual(
  [...new Set(blocks(style).map((block) => block.layer))],
  ["roku.reset", "roku", "unlayered"],
  "style.css has other layers than roku.reset, roku and the tokens",
);
assert.match(
  inLayer(style, "unlayered"),
  /--font-sans:/,
  "style.css does not have the tokens outside the layer",
);

// With the preset, the reset of presetWind4 goes below the classes; the
// utilities and the theme variables stay outside any layer.
const layered = await uno.generate("resize-none rounded-md", { preflights: true });
assert.match(
  inLayer(layered.css, "roku.reset"),
  /box-sizing:\s*border-box/,
  "the reset of presetWind4 is not in roku.reset",
);
assert.match(
  inLayer(layered.css, "unlayered"),
  /\.resize-none\s*\{/,
  "the utility resize-none is in a layer",
);
assert.match(
  inLayer(layered.css, "unlayered"),
  /--font-sans:/,
  "the theme variables are in a layer",
);

console.log("smoke: the built package loads in Node");
