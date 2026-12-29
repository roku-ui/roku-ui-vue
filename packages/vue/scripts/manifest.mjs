// Reads the sources and writes what an agent (or a person) looks things up in:
//
//   manifest.json                every token, class, component and composable, as data
//   docs/reference/tokens.md     the tokens, with their dark and light values
//   docs/reference/classes.md    the classes, by section
//   docs/components/*.md         the API block of each component page
//   llms.txt                     the index of the docs
//
// Descriptions are the comments in the sources: the comment above a CSS rule,
// the JSDoc of a prop, the `//` block at the top of a component. So the docs
// cannot say something the code does not.
//
//   node scripts/manifest.mjs           write the files
//   node scripts/manifest.mjs --check   exit 1 if a file on disk is out of date
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createCheckerByJson } from "vue-component-meta";

const root = new URL("../", import.meta.url);
const check = process.argv.includes("--check");
const stale = [];

function path(relative) {
  return fileURLToPath(new URL(relative, root));
}

function read(relative) {
  return readFileSync(path(relative), "utf8").replaceAll("\r\n", "\n");
}

function emit(relative, content) {
  const current = existsSync(path(relative)) ? read(relative) : null;
  if (current === content) {
    return;
  }
  if (check) {
    stale.push(relative);
    return;
  }
  writeFileSync(path(relative), content);
}

/** One line of prose from a comment: markers, indentation and line breaks removed. */
function prose(comment) {
  return comment
    .replaceAll(/^\/\*+|\*+\/$/g, "")
    .split("\n")
    .map((line) => line.replace(/^\s*\* ?/, "").trimEnd())
    .join("\n")
    .replace(/^\s*\n/, "")
    .trimEnd();
}

/** The explanation in a comment, without the markup example some of them end with. */
function summary(comment) {
  const lines = [];
  for (const line of prose(comment).split("\n")) {
    if (/^\s*<[a-z]/i.test(line)) {
      break;
    }
    lines.push(line.trim());
  }
  return lines.join(" ").replaceAll(/\s+/g, " ").replace(/:$/, ".").trim();
}

/** The markup example in a comment, if it has one. */
function example(comment) {
  const lines = prose(comment).split("\n");
  const start = lines.findIndex((line) => /^\s*<[a-z]/i.test(line));
  if (start === -1) {
    return;
  }
  const body = lines.slice(start);
  const indent = Math.min(...body.filter(Boolean).map((line) => line.match(/^\s*/)[0].length));
  return body
    .map((line) => line.slice(indent))
    .join("\n")
    .trim();
}

// ---------------------------------------------------------------------------
// CSS: a scan that knows comments, rules and at-rules, which is all the
// stylesheets use.
// ---------------------------------------------------------------------------

/** Calls `onRule(prelude, body, comment)` for every style rule, at any nesting depth. */
function scanCss(css, onRule, onBanner = () => {}) {
  let index = 0;
  let comment = null;
  let boundary = 0;

  function blockEnd(open) {
    let depth = 0;
    for (let i = open; i < css.length; i++) {
      if (css[i] === "{") {
        depth++;
      } else if (css[i] === "}" && --depth === 0) {
        return i;
      }
    }
    return css.length;
  }

  while (index < css.length) {
    if (css.startsWith("/*", index)) {
      const end = css.indexOf("*/", index) + 2;
      const text = css.slice(index, end);
      if (/^\/\* =+\n/.test(text)) {
        onBanner(text.replaceAll(/[/*=]/g, "").trim());
        comment = null;
      } else if (css.slice(boundary, index).trim() === "") {
        comment = text;
      }
      index = end;
      boundary = end;
      continue;
    }
    const char = css[index];
    if (char === "{") {
      const prelude = css.slice(boundary, index).trim();
      const end = blockEnd(index);
      if (
        prelude.startsWith("@keyframes") ||
        prelude.startsWith("@font-face") ||
        prelude.startsWith("@property")
      ) {
        index = end + 1;
      } else if (prelude.startsWith("@")) {
        index++;
      } else {
        onRule(prelude, css.slice(index + 1, end), comment);
        index = end + 1;
      }
      boundary = index;
      comment = null;
      continue;
    }
    if (char === "}" || char === ";") {
      boundary = index + 1;
      comment = null;
    }
    index++;
  }
}

function readTokens() {
  const css = read("../css/src/tokens.css");
  const tokens = new Map();

  function declarations(body, scheme) {
    let group = "";
    let pending = null;
    const pattern = /\/\*[\s\S]*?\*\/|(--[\w-]+)\s*:([^;]+);/g;
    for (const match of body.matchAll(pattern)) {
      if (!match[1]) {
        // A group heading: "/* ---- Surfaces: lowest to highest ---- */".
        const heading = match[0].startsWith("/* ---- ")
          ? match[0]
              .slice(8)
              .split(/:|----|\n/)[0]
              .trim()
          : "";
        if (heading) {
          group = heading;
          pending = null;
        } else {
          pending = summary(match[0]);
        }
        continue;
      }
      const name = match[1];
      const value = match[2].trim().replaceAll(/\s+/g, " ");
      const token = tokens.get(name) ?? { name, group, description: "" };
      if (scheme === "dark") {
        token.group = group;
        token.description = pending ?? "";
      }
      token[scheme] = value;
      tokens.set(name, token);
      pending = null;
    }
  }

  let seen = false;
  scanCss(css, (prelude, body) => {
    // The first :root rule declares the tokens; a later one (in a media query) only adjusts a value.
    if (prelude === ":root" && !seen) {
      seen = true;
      declarations(body, "dark");
    } else if (/^:root\[data-scheme=(["'])light\1\]$/.test(prelude)) {
      declarations(body, "light");
    }
  });
  return [...tokens.values()].map((token) => ({
    name: token.name,
    group: token.group,
    description: token.description,
    dark: token.dark,
    ...(token.light && token.light !== token.dark ? { light: token.light } : {}),
  }));
}

const transitionSuffix = /-(?:enter-active|leave-active|enter-from|leave-to|move)$/;

function readClasses() {
  const css = read("../css/src/components.css");
  const classes = new Map();
  const states = new Set();
  const transitions = new Set();
  const defined = new Set();
  let section = "";

  scanCss(
    css,
    (prelude, _body, comment) => {
      const names = [...prelude.matchAll(/\.(-?[a-z_][\w-]*)/gi)].map((match) => match[1]);
      for (const name of names) {
        if (name.startsWith("is-")) {
          states.add(name);
        } else if (transitionSuffix.test(name)) {
          transitions.add(name.replace(transitionSuffix, ""));
        } else if (!classes.has(name)) {
          classes.set(name, { name, section, description: "", example: undefined });
        }
      }
      // The comment above a rule describes the class the rule is about: the one
      // its first selector is made of.
      const subject = prelude
        .split(",")[0]
        .trim()
        .split(/\s+/)[0]
        .match(/^[a-z]*\.(-?[a-z_][\w-]*)$/i)?.[1];
      const entry = subject && classes.get(subject);
      // A class belongs to the section that defines it, not the one that first mentions it.
      if (entry && !defined.has(subject)) {
        defined.add(subject);
        entry.section = section;
      }
      if (comment && entry && !entry.description) {
        entry.description = summary(comment);
        entry.example = example(comment);
      }
    },
    (banner) => {
      section = banner;
    },
  );

  const list = [...classes.values()].map((entry) => {
    const [block] = entry.name.split(/__|--/);
    const kind = entry.name === block ? "block" : entry.name.includes("--") ? "variant" : "part";
    return {
      name: entry.name,
      kind,
      block,
      section: entry.section,
      description: entry.description,
      ...(entry.example ? { example: entry.example } : {}),
    };
  });
  return { classes: list, states: [...states].sort(), transitions: [...transitions].sort() };
}

// ---------------------------------------------------------------------------
// Components and composables
// ---------------------------------------------------------------------------

function leadingComment(source) {
  const script = source.slice(source.indexOf(">", source.indexOf("<script")) + 1);
  const lines = [];
  for (const line of script.split("\n").slice(1)) {
    if (!line.startsWith("//")) {
      break;
    }
    lines.push(line.replace(/^\/\/ ?/, ""));
  }
  return lines.join("\n").trim();
}

/** The JSDoc above an event in a `defineEmits<{ … }>()` block. */
function emitDoc(source, name) {
  const block = source.match(/defineEmits<\{([\s\S]*?)\}>\(\)/)?.[1] ?? "";
  // The comment must be the one right above the event: it may not run past a `*/`.
  return (
    block
      .match(new RegExp(String.raw`/\*\*((?:(?!\*/)[\s\S])*?)\*/\s*${name}:`))?.[1]
      .replaceAll(/^\s*\*\s?/gm, "")
      .trim() ?? ""
  );
}

/**
 * A union of string literals, in the order the source writes it. The type
 * checker lists the members in the order it first met each literal anywhere in
 * the program, so adding a component could reorder the unions of another.
 */
function unionType(type, source, name) {
  const members = type.split(" | ");
  if (members.length < 2 || !members.every((member) => /^"[^"]*"$/.test(member))) {
    return type;
  }
  const written = source.match(
    new RegExp(String.raw`\b${name}\??:\s*\|?\s*((?:(["'])[^"']*\2\s*\|\s*)+(["'])[^"']*\3)`),
  )?.[1];
  const order = written?.split("|").map((member) => `"${member.trim().slice(1, -1)}"`) ?? [];
  return order.length === members.length && members.every((member) => order.includes(member))
    ? order.join(" | ")
    : type;
}

function readComponents() {
  const checker = createCheckerByJson(
    path("."),
    { extends: "../../tsconfig.json", include: ["src"] },
    { forceUseTs: true, noDeclarations: true },
  );
  const files = readdirSync(path("src/components"))
    .filter((file) => file.endsWith(".vue"))
    .sort();
  return files.map((file) => {
    const meta = checker.getComponentMeta(path(`src/components/${file}`));
    const source = read(`src/components/${file}`);
    const events = new Set(meta.events.map((event) => event.name));
    const props = meta.props
      .filter((prop) => !prop.global)
      .map((prop) => {
        const model = events.has(`update:${prop.name}`);
        return {
          name: prop.name,
          type: unionType(prop.type.replace(/ \| undefined$/, ""), source, prop.name),
          required: prop.required,
          ...(prop.default === undefined ? {} : { default: prop.default }),
          ...(model
            ? { model: prop.name === "modelValue" ? "v-model" : `v-model:${prop.name}` }
            : {}),
          description: prop.description.replaceAll(/\s+/g, " ").trim(),
        };
      });
    return {
      name: file.replace(".vue", ""),
      source: `src/components/${file}`,
      doc: `docs/components/${file.replace(".vue", ".md")}`,
      description: leadingComment(source),
      props,
      events: meta.events
        .filter((event) => !event.name.startsWith("update:"))
        .map((event) => ({
          name: event.name,
          type: event.type,
          description: (event.description || emitDoc(source, event.name))
            .replaceAll(/\s+/g, " ")
            .trim(),
        })),
      slots: meta.slots.map((slot) => ({
        name: slot.name,
        // A slot that passes nothing has no props worth listing.
        type: slot.type === "any" || slot.type === "{}" ? "" : slot.type,
        description: (slot.description ?? "").replaceAll(/\s+/g, " ").trim(),
      })),
    };
  });
}

/** What a composable returns: the members of its `return { … }`, each with the comment above it. */
function returned(lines, from) {
  const start = lines.findIndex((line, index) => index > from && line === "  return {");
  const end = lines.findIndex((line, index) => index > from && line === "}");
  if (start === -1 || start > end) {
    return [];
  }
  const members = [];
  let doc = "";
  for (const line of lines.slice(start + 1, end)) {
    const comment = line.match(/^ {4}\/\*\* (.*) \*\/$/);
    const member = line.match(/^ {4}(\w+)[,:]/);
    if (comment) {
      doc = comment[1];
    } else if (member) {
      members.push({ name: member[1], description: doc });
      doc = "";
    }
  }
  return members;
}

/** The names in the braces of an import or export. */
function listed(names) {
  return names
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}

/**
 * The exported type declarations of a file, as written. One it takes from the
 * core (`export type { ToastTone } from '@roku-ui/core'`, or `export type Toast =
 * CoreToast<IconSource>`) is listed as the core writes it.
 */
function declarations(source, names) {
  const taken = new Set([
    ...[...source.matchAll(/^export type \{([^}]+)\} from (["'])@roku-ui\/core\2/gm)].flatMap(
      (match) => listed(match[1]),
    ),
    ...[...source.matchAll(/^export type (\w+) = Core\1\b/gm)].map((match) => match[1]),
  ]);
  if (taken.size > 0) {
    return declarations(coreTypes(), new Set([...taken].filter((name) => names.has(name))));
  }
  const found = [];
  for (const match of source.matchAll(
    /^export (?:interface (\w+) [^\n]*\{\n[\s\S]*?\n\}|type (\w+) =[\s\S]*?;(?!\n[ }]))$/gm,
  )) {
    if (names.has(match[1] ?? match[2])) {
      found.push(match[0].replace(/^export /, ""));
    }
  }
  return found.join("\n\n");
}

/** The sources of the core, with `Icon` as what it is here. */
function coreTypes() {
  return readdirSync(path("../core/src"))
    .sort()
    .map((file) => read(`../core/src/${file}`))
    .join("\n")
    .replaceAll("<Icon = string>", "")
    .replaceAll(/\bIcon\b/g, "IconSource");
}

function exportedFrom(kind) {
  const pattern = new RegExp(String.raw`^export ${kind}\{([^}]+)\} from ["']\./composables/`, "gm");
  return new Set([...read("src/index.ts").matchAll(pattern)].flatMap((match) => listed(match[1])));
}

function readComposables() {
  const exported = exportedFrom("");
  const types = exportedFrom("type ");
  const result = [];
  for (const file of readdirSync(path("src/composables")).sort()) {
    const source = read(`src/composables/${file}`);
    const lines = source.split("\n");
    const inFile = [];
    for (let i = 0; i < lines.length; i++) {
      const name = lines[i].match(/^export (?:function|const) (\w+)/)?.[1];
      if (!name || !exported.has(name)) {
        continue;
      }
      let end = i;
      while (!lines[end].trimEnd().endsWith("{")) {
        end++;
      }
      const signature = lines
        .slice(i, end + 1)
        .join("\n")
        .replace(/^export (?:function|const) /, "")
        .replace(/\s*(?:=\s*)?\{$/, "");
      let start = i - 1;
      let doc = "";
      if (lines[start]?.trim() === "*/") {
        while (!lines[start].trim().startsWith("/**")) {
          start--;
        }
        doc = prose(lines.slice(start, i).join("\n")).trim();
      }
      inFile.push({
        name,
        source: `src/composables/${file}`,
        signature,
        description: doc,
        returns: returned(lines, end),
      });
    }
    // The types of a file are listed once, with its last composable: the one the file is named after.
    const owner = inFile.at(-1);
    const text = declarations(source, types);
    if (owner && text) {
      owner.types = text;
    }
    result.push(...inFile);
  }
  return result.sort((a, b) => a.name.localeCompare(b.name));
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

/**
 * Prose from a source comment, as Markdown: a tag written bare (<RDialog>) is
 * put in backticks, or a Markdown renderer takes it for HTML and drops it.
 */
function tagsAsCode(text) {
  return String(text)
    .split("`")
    .map((part, index) =>
      index % 2 === 1 ? part : part.replaceAll(/<\/?[a-z][^<>]*>/gi, (tag) => `\`${tag}\``),
    )
    .join("`");
}

function cell(text) {
  return tagsAsCode(text)
    .replaceAll("|", String.raw`\|`)
    .replaceAll("\n", " ");
}

function table(head, rows) {
  return [
    `| ${head.join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`),
  ].join("\n");
}

const generated =
  "<!-- Generated by scripts/manifest.mjs from the sources. Do not edit: change the source comment and run `pnpm gen`. -->";

function tokensDoc(tokens) {
  const groups = [...new Set(tokens.map((token) => token.group))];
  const parts = [
    generated,
    "",
    "# Tokens",
    "",
    "Every token is a CSS custom property on `:root`, defined in `dist/tokens.css`.",
    'Dark is the default; the light value applies under `<html data-scheme="light">`.',
    "A token with no light value is the same in both.",
    "",
    "Read a token with `var(--name)`. To change the look of an app, redefine tokens in",
    "the app's own stylesheet (see [theming](../theming.md)); never restyle a class.",
  ];
  for (const group of groups) {
    const rows = tokens.filter((token) => token.group === group);
    parts.push(
      "",
      `## ${group}`,
      "",
      table(
        ["Token", "Dark", "Light", "Use"],
        rows.map((token) => [
          `\`${token.name}\``,
          `\`${token.dark}\``,
          token.light ? `\`${token.light}\`` : "",
          token.description,
        ]),
      ),
    );
  }
  return `${parts.join("\n")}\n`;
}

function classesDoc({ classes, states, transitions }) {
  const sections = [...new Set(classes.map((entry) => entry.section))];
  const parts = [
    generated,
    "",
    "# Classes",
    "",
    "Plain global CSS in `dist/components.css`. A block (`.btn`), its parts",
    "(`.dialog__title`) and its variants (`.btn--primary`). Only the names listed here",
    "exist: `roku check` reports a variant or part that does not.",
    "",
    `State is one of ${states.map((state) => `\`.${state}\``).join(", ")}, or the matching aria attribute`,
    '(`aria-pressed="true"`, `aria-selected="true"`, `aria-current="page"`, `aria-checked="true"`,',
    '`aria-invalid="true"`, `aria-expanded="true"`, `aria-disabled="true"`): prefer the attribute, it',
    "tells a screen reader the same thing.",
    "",
    `Transition names for \`<Transition name="…">\`: ${transitions.map((name) => `\`${name}\``).join(", ")}.`,
  ];
  for (const section of sections) {
    parts.push("", `## ${section}`);
    const blocks = classes.filter((entry) => entry.section === section && entry.kind === "block");
    for (const block of blocks) {
      const members = classes.filter(
        (entry) => entry.block === block.name && entry.kind !== "block",
      );
      parts.push("", `### \`.${block.name}\``, "");
      if (block.description) {
        parts.push(tagsAsCode(block.description), "");
      }
      if (block.example) {
        parts.push("```html", block.example, "```", "");
      }
      if (members.length > 0) {
        parts.push(
          table(
            ["Class", "Kind", "Use"],
            members.map((entry) => [`\`.${entry.name}\``, entry.kind, entry.description]),
          ),
          "",
        );
      }
      if (parts.at(-1) === "") {
        parts.pop();
      }
    }
  }
  return `${parts.join("\n")}\n`;
}

function apiBlock(component) {
  const parts = [];
  if (component.props.length > 0) {
    parts.push(
      "### Props",
      "",
      table(
        ["Prop", "Type", "Default", "Use"],
        component.props.map((prop) => [
          `\`${prop.model ?? prop.name}\`${prop.required ? " (required)" : ""}`,
          `\`${prop.type}\``,
          prop.default === undefined ? "" : `\`${prop.default}\``,
          prop.description,
        ]),
      ),
    );
  }
  if (component.events.length > 0) {
    parts.push(
      "",
      "### Events",
      "",
      table(
        ["Event", "Payload", "When"],
        component.events.map((event) => [
          `\`${event.name}\``,
          `\`${event.type}\``,
          event.description,
        ]),
      ),
    );
  }
  if (component.slots.length > 0) {
    parts.push(
      "",
      "### Slots",
      "",
      table(
        ["Slot", "Props", "Use"],
        component.slots.map((slot) => [
          `\`${slot.name}\``,
          slot.type ? `\`${slot.type}\`` : "",
          slot.description,
        ]),
      ),
    );
  }
  return parts.join("\n").trim();
}

const demoStart = "<!-- demo:start -->";
const demoEnd = "<!-- demo:end -->";
const apiStart = "<!-- api:start -->";
const apiEnd = "<!-- api:end -->";

function componentDoc(component) {
  const block = `${apiStart}\n${apiBlock(component)}\n${apiEnd}`;
  if (!existsSync(path(component.doc))) {
    return `# ${component.name}\n\n${component.description}\n\n## API\n\n${block}\n`;
  }
  let current = read(component.doc);
  const start = current.indexOf(apiStart);
  const end = current.indexOf(apiEnd);
  if (start === -1 || end === -1) {
    throw new Error(`${component.doc} has no ${apiStart} … ${apiEnd} block`);
  }
  current = current.slice(0, start) + block + current.slice(end + apiEnd.length);

  // The example is the demo the documentation site runs, so it is code that
  // compiles and works: site/demos/<Name>.vue, copied in between the markers.
  const demoFrom = current.indexOf(demoStart);
  const demoTo = current.indexOf(demoEnd);
  if (demoFrom !== -1 && demoTo !== -1) {
    const demo = read(`../../site/demos/${component.name}.vue`).trim();
    current = `${current.slice(0, demoFrom)}${demoStart}\n\`\`\`vue\n${demo}\n\`\`\`\n${demoEnd}${current.slice(demoTo + demoEnd.length)}`;
  }
  return current;
}

// A page written by hand runs an example where it has the markers of one:
// site/examples/<Name>.vue, copied in between them, as a component page runs its demo.
const exampleBlock = /<!-- example:start (\w+) -->\n[\s\S]*?<!-- example:end -->/g;

function withExamples(page) {
  return page.replaceAll(
    exampleBlock,
    (_block, name) =>
      `<!-- example:start ${name} -->\n\`\`\`vue\n${read(`../../site/examples/${name}.vue`).trim()}\n\`\`\`\n<!-- example:end -->`,
  );
}

function firstSentence(text) {
  const flat = text.replaceAll(/\s+/g, " ").trim();
  const end = flat.search(/[.:](?: |$)/);
  return end === -1 ? flat : flat.slice(0, end + 1).replace(/:$/, ".");
}

function llms(manifest) {
  const lines = [
    "# Roku UI (@roku-ui/vue)",
    "",
    "> A quiet, compact design language for Vue 3 apps. Plain CSS tokens and classes do the",
    "> drawing; a few components add behaviour. No provider, no required build plugin.",
    "",
    "All paths are relative to the package root (`node_modules/@roku-ui/vue/`). Read",
    "`docs/rules.md` before writing interface code with this library.",
    "",
    "## Guides",
    "",
    "- [Setup](docs/setup.md): install, loading the styles (and their cascade layer, `roku`), the hosts to mount",
    "- [Rules](docs/rules.md): what the design does and never does; read this first",
    "- [Recipes](docs/recipes.md): markup for a page, a form, a list, an empty state",
    "- [Theming](docs/theming.md): changing accent, radius, density per app; light and dark",
    "- [Checking](docs/check.md): `roku check`, which finds classes, tokens and props that do not exist, and native controls the rules replace",
    "- [Migrating from 0.x](docs/migration.md): what stands in place of each component, composable and token of the old library",
    "",
    "## Reference",
    "",
    "- [Tokens](docs/reference/tokens.md): every custom property with its dark and light value",
    "- [Classes](docs/reference/classes.md): every class, by section, with markup examples",
    "- [Composables](docs/composables.md): toasts, confirm, menus, scheme, focus, placement",
    "- [manifest.json](manifest.json): all of the above as data",
    "",
    "## Components",
    "",
    ...manifest.components.map(
      (component) =>
        `- [${component.name}](${component.doc}): ${firstSentence(component.description)}`,
    ),
    "",
  ];
  return lines.join("\n");
}

function composablesDoc(composables) {
  const parts = [
    generated,
    "",
    "# Composables",
    "",
    "Imported from `@roku-ui/vue`, with the one directive (`vTooltip`). `useToast`, `useConfirm` and `useMenu` keep their state",
    "in the module, so they can be called anywhere (a store, an event handler), not only in",
    "`setup`; each needs its host component mounted once (see [setup](setup.md)).",
  ];
  for (const item of composables) {
    parts.push(
      "",
      `## ${item.name}`,
      "",
      "```ts",
      item.signature,
      "```",
      "",
      tagsAsCode(item.description),
    );
    if (item.returns.length > 0) {
      parts.push(
        "",
        "Returns:",
        "",
        ...item.returns.map(
          (member) => `- \`${member.name}\`${member.description ? `: ${member.description}` : ""}`,
        ),
      );
    }
    if (item.types) {
      parts.push("", "```ts", item.types, "```");
    }
  }
  return `${parts.join("\n")}\n`;
}

const pkg = JSON.parse(read("package.json"));
const css = readClasses();
const manifest = {
  name: pkg.name,
  version: pkg.version,
  tokens: readTokens(),
  classes: css.classes,
  states: css.states,
  transitions: css.transitions,
  components: readComponents(),
  composables: readComposables(),
};

emit("manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
emit("docs/reference/tokens.md", tokensDoc(manifest.tokens));
emit("docs/reference/classes.md", classesDoc(css));
emit("docs/composables.md", composablesDoc(manifest.composables));
for (const component of manifest.components) {
  emit(component.doc, componentDoc(component));
}
emit("llms.txt", llms(manifest));
for (const name of readdirSync(path("docs"))) {
  if (name.endsWith(".md") && name !== "composables.md") {
    emit(`docs/${name}`, withExamples(read(`docs/${name}`)));
  }
}

if (stale.length > 0) {
  console.error(`Out of date: ${stale.join(", ")}. Run \`pnpm gen\`.`);
  process.exit(1);
}
console.log(
  `${manifest.tokens.length} tokens, ${manifest.classes.length} classes, ${manifest.components.length} components, ${manifest.composables.length} composables`,
);
