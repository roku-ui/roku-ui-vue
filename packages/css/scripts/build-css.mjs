// Writes the stylesheets of the package from src. No processing beyond
// the cascade layer: the sources are plain CSS and ship as written, comments
// included, so the files in dist read the same as the ones in src.
//
// Everything the library styles is in the cascade layer `roku`, so CSS the app
// writes outside a layer (its own rules, UnoCSS utilities) wins over a class
// whatever the specificity of the class's selector. The reset is in
// `roku.reset`, below the classes. The tokens are outside any layer: they
// must replace the preset's theme variables of the same name, which are
// outside one too.
//
//   dist/reset.css       the reset, in roku.reset          (load first)
//   dist/components.css  the classes, in roku              (load before utilities)
//   dist/tokens.css      tokens + element defaults in roku (load after utilities)
//   dist/style.css       all of it, for an app with no utility framework
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const dir = new URL("../src/", import.meta.url);
const out = new URL("../dist/", import.meta.url);

function read(name) {
  return readFileSync(new URL(name, dir), "utf8").replaceAll("\r\n", "\n").trimEnd();
}

function layer(name, css) {
  return `@layer ${name} {\n\n${css}\n\n}`;
}

function write(name, parts) {
  writeFileSync(new URL(name, out), `${parts.join("\n\n")}\n`);
}

const reset = layer("roku.reset", read("reset.css"));
const components = layer("roku", read("components.css"));
const tokens = read("tokens.css");
const base = layer("roku", read("base.css"));

mkdirSync(out, { recursive: true });
write("reset.css", [reset]);
write("components.css", [components]);
write("tokens.css", [tokens, base]);
write("style.css", [reset, components, tokens, base]);
