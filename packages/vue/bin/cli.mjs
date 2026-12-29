// The `roku` command, as a function: bin/roku.mjs runs it, and the tests call it
// without starting a process for each case.
//
// roku check [paths…]   find classes, tokens and components that do not exist, colours written
//                       by hand, and native controls the rules say never to use
// roku theme <colour>  the CSS of an accent made from one colour, for each scheme
// roku docs [name]      print a page of the docs; without a name, the index
//
// Both read what ships in this package (manifest.json, docs/), so they describe
// the installed version and need no network.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { accentFor, judge, needs, parse, toCss } from "./color.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(readFileSync(path.join(root, "manifest.json"), "utf8"));

const help = `roku ${manifest.version}

  roku check [paths…] [--strict] [--json]
      Check source files (default: src) against the design:
        unknown-class     a variant or part that does not exist, such as btn--large         (error)
        extended-class    a variant or part the app added to a Roku UI block                (warning)
        unknown-token     var(--name) that neither Roku UI nor the app defines              (error)
        raw-color         a colour written by hand in a stylesheet instead of a token       (warning)
        removed-component a component that was removed, such as RIconButton                 (error)
        removed-prop      a prop that was renamed, such as <RTabs :tabs>                    (error)
        native-select     a <select>, where RSelect belongs                                 (error)
        native-datalist   a <datalist> or <input list>, where RCombobox belongs             (error)
        native-dialog     window.confirm, alert, prompt: useConfirm, useToast               (error)
        native-title      a title on an HTML element, where v-tooltip belongs               (warning)
        native-field      <input type="number">, "date" or "time": RNumberField, RDatePicker, RTimeField   (warning)
        native-secret     <input type="password"> for a secret, where RSecretField belongs  (warning)
        heavy-weight      font-weight above 500, font-semibold, font-bold                   (warning)
        low-contrast      an --accent that text on it, or the page under it, does not read on  (warning)
      Exits 1 on an error; with --strict, on a warning too.
      A line containing "roku-ignore" is skipped. Each message says what to write instead.

  roku theme <colour> [--tint]
      Print the CSS of an accent made from one colour (#hex, rgb(), oklch()): its hue
      kept, its lightness set for each scheme so that text on it reads at 4.5:1 and
      it on the page at 3:1. --tint leans the greys to its hue as well.

  roku docs [name]
      Print a page: a component (RDialog), a guide (rules, setup, recipes, theming,
      check), or a reference (tokens, classes, composables). No name: the index.
`;

// ---------------------------------------------------------------------------
// check
// ---------------------------------------------------------------------------

const sourceExtensions = new Set([".vue", ".css", ".html", ".ts", ".tsx", ".js", ".jsx", ".mjs"]);
const skippedDirs = new Set(["node_modules", "dist", ".git", ".output", ".nuxt", "coverage"]);

const classNames = new Set(manifest.classes.map((entry) => entry.name));
const blocks = new Set(
  manifest.classes.filter((entry) => entry.kind === "block").map((entry) => entry.name),
);
const tokenNames = new Set(manifest.tokens.map((token) => token.name));

function walk(target, files) {
  const stat = statSync(target);
  if (stat.isFile()) {
    if (sourceExtensions.has(path.extname(target))) {
      files.push(target);
    }
    return;
  }
  for (const name of readdirSync(target)) {
    if (!skippedDirs.has(name) && !name.endsWith(".gen.ts") && !name.endsWith(".d.ts")) {
      walk(path.join(target, name), files);
    }
  }
}

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}

function nearest(name, candidates) {
  let best;
  let bestDistance = 3;
  for (const candidate of candidates) {
    const d = distance(name, candidate);
    if (d < bestDistance) {
      best = candidate;
      bestDistance = d;
    }
  }
  return best;
}

/** The ranges of `text` that are CSS: all of a .css file, the <style> blocks and style attributes of the rest. */
function styleRanges(file, text) {
  if (path.extname(file) === ".css") {
    return [[0, text.length]];
  }
  const ranges = [];
  for (const match of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)) {
    const start = match.index + match[0].indexOf(">") + 1;
    ranges.push([start, start + match[1].length]);
  }
  for (const match of text.matchAll(/\sstyle="([^"]*)"/g)) {
    const start = match.index + match[0].indexOf('"') + 1;
    ranges.push([start, start + match[1].length]);
  }
  return ranges;
}

// ---------------------------------------------------------------------------
// usage: what the rules page says never to write
// ---------------------------------------------------------------------------

// What a release removed or renamed. Code written from memory of an older version
// fails here with what to write now. Add to it at every removal or rename.
const removed = {
  components: {
    RIconButton: {
      use: '`<RButton icon="…" label="…" />` with no text (`tone="filled"` is now `variant="secondary"`)',
      docs: "RButton",
    },
    RCopyButton: {
      use: '`<RButton :copy="text" label="…" size="sm" />` (the event after copying is `copied`)',
      docs: "RButton",
    },
  },
  props: {
    RTabs: { tabs: "options" },
  },
};

// What the library before 1.0 exported, and what stands in its place (docs/migration.md).
// The names are common words (`Image`, `Tag`), so one is only reported where it is
// imported from a package of the library, or written as its Nuxt module named it (`RBtn`).
const legacy = {
  AppShell: "the classes `.shell` and `RSidebar`",
  AspectRatio: "the CSS property `aspect-ratio`",
  AutoHeightTransition: "the class `.fold`",
  Avatar: "the class `.avatar`",
  Btn: "`RButton`",
  BtnGroup: "`RSegmented`",
  Calendar: "`RCalendar`",
  CalendarInput: "`RDatePicker`",
  ChatContainer: "the class `.chat`",
  ChatMessage: "the class `.message`",
  ChatSystem: "the class `.chat` with `RComposer`",
  Checkbox: '`<input class="checkbox" type="checkbox">`',
  Chip: "the class `.chip`",
  ColorInput: "`RColorField`",
  ColorSwatch: "the class `.swatch`",
  Drawer: "`RDialog` with a `placement`",
  Dropzone: "`RDropzone`",
  FullscreenOverlay: '`RDialog` with `size="full"`',
  Icon: 'an icon class on a `<span aria-hidden="true">`',
  Image: "an `<img>`",
  Indicator: "the class `.indicator`",
  Menu: "`useMenu` with `RMenuHost`",
  MenuItem: "`useMenu` with `RMenuHost`",
  Modal: "`RDialog`",
  ModalSystem: "`useConfirm` with `RConfirmHost`",
  Notification: "the class `.callout`, or `useToast`",
  NotificationSystem: "`RToastHost`",
  Notifications: "`useToast`",
  NumberField: "`RNumberField`",
  Overlay: "the class `.overlay-backdrop`",
  Paper: "the class `.panel`",
  PinInput: "`RPinField`",
  Popover: "`RPopover`",
  Progress: "the class `.progress`",
  Rating: "`RRating`",
  RokuProvider: "nothing: there is no provider",
  SchemeSwitch: "`useScheme` with an `RButton`",
  ScrollArea: "the CSS property `overflow`",
  Select: "`RSelect`",
  SelectArea: "`useDragSelect`",
  Slider: '`<input class="slider" type="range">`',
  Step: "the class `.steps`",
  Switch: "`RSwitch`",
  TabItem: "`RTabs`",
  Tabs: "`RTabs`",
  Tag: "the class `.chip`",
  TextField: '`<input class="input">` in a `.field`',
  ThemeProvider: "the tokens",
  Tooltip: "`v-tooltip`",
  TreeList: "`RTree`",
  VirtualWaterfall: "`Waterfall` from the package `vue-wf`",
  Waterfall: "`Waterfall` from the package `vue-wf`",
  rokuPreset: "`presetRoku` from `@roku-ui/vue/uno`",
  useId: "`useId` from `vue`",
  useNotifications: "`useToast`",
  useSchemeString: "`useScheme`",
  useThemeStyles: "the tokens",
};

const componentNames = new Set(manifest.components.map((component) => component.name));

/** The old name behind an identifier: `AppShellHeader` is a part of `AppShell`. */
function legacyUse(name) {
  return Object.hasOwn(legacy, name)
    ? legacy[name]
    : /^AppShell(?:Aside|Footer|Header|Main|Navbar)$/.test(name)
      ? legacy.AppShell
      : undefined;
}

// The HTML elements, so that a component never counts as one (`<Button>`, `<icon>`).
const htmlTags = new Set(
  `a abbr address area article aside audio b bdi bdo blockquote body br button canvas
  caption cite code col colgroup data datalist dd del details dfn dialog div dl dt em fieldset figcaption figure
  footer form h1 h2 h3 h4 h5 h6 header hgroup hr i img input ins kbd label legend li main mark menu meter nav ol
  optgroup option output p picture pre progress q rp rt ruby s samp search section select small span strong sub
  summary sup table tbody td textarea tfoot th thead time tr u ul var video`.split(/\s+/),
);
// Where `title` is not a tooltip: it names a frame, spells out an abbreviation, or labels a stylesheet.
const titledTags = new Set(["abbr", "dfn", "iframe", "link", "style", "object", "embed"]);

const tagPattern =
  /<([a-z][\w.:-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>=`]+))?)*)\s*\/?>/gi;
const attrPattern = /([^\s"'<>/=]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'<>=`]+))?/g;
const weightPattern = /font-weight\s*:\s*(?:bold(?:er)?|[6-9]00)\b/g;
const weightClassPattern = /(?<![\w-])font-(?:semibold|bold|extrabold|black)(?![\w-])/g;
const dialogPattern =
  /(?<![\w$.])(?:(?:window|globalThis)\s*\??\.\s*)?(confirm|alert|prompt)\s*\(/g;

const scriptKeywords = new Set(["return", "typeof", "case", "in", "of", "void", "await", "yield"]);

function weightMessage(written) {
  return `\`${written}\`: the design has two weights, 400 and 500. Use 500 (\`font-weight: 500\`, \`font-medium\`); hierarchy comes from weight and colour, not bold (\`roku docs rules\`).`;
}

function camel(name) {
  return name.replaceAll(/-(\w)/g, (_, letter) => letter.toUpperCase());
}

function pascal(name) {
  return camel(name).replace(/^\w/, (letter) => letter.toUpperCase());
}

/** Replace `text[start, end)` with spaces, keeping line breaks, so offsets still point at the original. */
function blank(text, start, end) {
  return text.slice(0, start) + text.slice(start, end).replaceAll(/[^\n]/g, " ") + text.slice(end);
}

/** Script with its comments and the contents of its strings, template literals and regular expressions blanked. */
function maskScript(code) {
  let out = "";
  let i = 0;
  let last = "";
  let word = "";
  while (i < code.length) {
    const char = code[i];
    const next = code[i + 1];
    let end = -1;
    if (char === "/" && next === "/") {
      end = code.indexOf("\n", i);
      end = end === -1 ? code.length : end;
    } else if (char === "/" && next === "*") {
      end = code.indexOf("*/", i + 2);
      end = end === -1 ? code.length : end + 2;
    } else if (
      char === '"' ||
      char === "'" ||
      char === "`" ||
      (char === "/" && /^$|[(,=:[!&|?{};+\-*%<>~^]$/.test(last))
    ) {
      end = i + 1;
      let inClass = false;
      while (end < code.length) {
        const c = code[end];
        if (c === "\\") {
          end += 2;
          continue;
        }
        if (char === "/" && c === "[") {
          inClass = true;
        } else if (char === "/" && c === "]") {
          inClass = false;
        } else if ((c === char && !inClass) || (c === "\n" && char !== "`")) {
          break;
        }
        end++;
      }
      end = Math.min(end + 1, code.length);
      // Keep the quotes, so `emit('confirm')` still reads as a call with an argument.
      out += char + code.slice(i + 1, end - 1).replaceAll(/[^\n]/g, " ") + code[end - 1];
      last = char;
      word = "";
      i = end;
      continue;
    }
    if (end !== -1) {
      out += code.slice(i, end).replaceAll(/[^\n]/g, " ");
      word = "";
      i = end;
      continue;
    }
    out += char;
    word = /[\w$]/.test(char) ? word + char : "";
    if (!/\s/.test(char)) {
      // After a keyword such as `return`, a slash starts a regular expression.
      last = scriptKeywords.has(word) ? "(" : char;
    }
    i++;
  }
  return out;
}

/**
 * The file split into what is markup and what is script, each as a copy of the whole
 * text with everything else (and comments, and the contents of strings) blanked.
 */
function sections(file, text) {
  const extension = path.extname(file);
  const empty = text.replaceAll(/[^\n]/g, " ");
  if ([".ts", ".tsx", ".js", ".jsx", ".mjs"].includes(extension)) {
    return { markup: "", script: maskScript(text) };
  }
  if (extension !== ".vue" && extension !== ".html") {
    return { markup: "", script: "" };
  }
  let script = empty;
  let markup = text;
  for (const match of text.matchAll(/(<(script|style)\b[^>]*>)([\s\S]*?)<\/\2>/g)) {
    const start = match.index + match[1].length;
    const end = start + match[3].length;
    markup = blank(markup, match.index, match.index + match[0].length);
    if (match[2] === "script" && !/type=["'](?!module|text\/javascript)/.test(match[1])) {
      script = script.slice(0, start) + maskScript(match[3]) + script.slice(end);
    }
  }
  if (extension === ".vue") {
    // Only the <template> block is markup; whatever else an SFC holds (<i18n>, <docs>) is not.
    const open = text.match(/^<template\b[^>]*>/m);
    const close = text.lastIndexOf("</template>");
    markup =
      open && close > open.index
        ? blank(blank(markup, close, markup.length), 0, open.index + open[0].length)
        : empty;
  }
  for (const match of markup.matchAll(/<!--[\s\S]*?(?:-->|$)/g)) {
    markup = blank(markup, match.index, match.index + match[0].length);
  }
  return { markup, script };
}

/** Names the script declares or imports, so that a call to one is not the browser's. */
function declaresName(script, name) {
  return (
    new RegExp(String.raw`\b(?:const|let|var|function\*?|class|import)\s+${name}\b`).test(script) ||
    new RegExp(String.raw`\b(?:const|let|var)\s*[{[][^}\]]*\b${name}\b`).test(script) ||
    new RegExp(String.raw`\bimport\s*(?:type\s*)?(?:[\w$]+\s*,\s*)?\{[^}]*\b${name}\b`).test(
      script,
    ) ||
    new RegExp(String.raw`[(,]\s*${name}\s*[,):=?]`).test(script)
  );
}

/** The index just past the parenthesis that closes the one at `open`. */
function closingParen(code, open) {
  let depth = 0;
  for (let i = open; i < code.length; i++) {
    if (code[i] === "(") {
      depth++;
    } else if (code[i] === ")" && --depth === 0) {
      return i + 1;
    }
  }
  return code.length;
}

const dialogUse = {
  confirm:
    "Ask with `useConfirm`: `if (await useConfirm().confirm({ title: 'Delete this?', danger: true })) …`, and mount one `<RConfirmHost />` (`roku docs composables`).",
  alert:
    "Say it with `useToast`: `useToast().show('Saved')`, and mount one `<RToastHost />` (`roku docs composables`).",
  prompt:
    "Ask with `useConfirm`: `const name = await useConfirm().prompt({ title: 'Rename', label: 'Name' })`, and mount one `<RConfirmHost />` (`roku docs composables`).",
};

const legacyImportPattern = /\bimport\s*\{([^}]*)\}\s*from\s*["']@roku-ui\/(?:vue|preset)["']/g;

/** Imports of what the library no longer exports. `script` has strings blanked, so it says which imports are code. */
function checkImports(text, script, report) {
  for (const match of text.matchAll(legacyImportPattern)) {
    if (!script.startsWith("import", match.index)) {
      continue;
    }
    const from = match.index + match[0].indexOf("{") + 1;
    for (const name of match[1].matchAll(/(?:^|,)\s*(\w+)/g)) {
      const use = legacyUse(name[1]);
      if (use) {
        report(
          from + name.index + name[0].length - name[1].length,
          "removed-component",
          "error",
          `\`${name[1]}\` is from before 1.0. Use ${use} (\`roku docs migration\`).`,
        );
      }
    }
  }
}

function checkMarkup(markup, script, report) {
  for (const tag of markup.matchAll(tagPattern)) {
    const name = tag[1];
    const attrs = new Map();
    for (const attr of tag[2].matchAll(attrPattern)) {
      if (/^(?::|v-bind:)?class$/.test(attr[1]) && attr[2]) {
        for (const weight of attr[2].matchAll(weightClassPattern)) {
          report(
            tag.index + 1 + name.length + attr.index + attr[0].indexOf(attr[2]) + weight.index,
            "heavy-weight",
            "warning",
            weightMessage(weight[0]),
          );
        }
      }
      const key = attr[1].replace(/^(?::|v-bind:)/, "").replace(/\..*$/, "");
      const value = attr[2]?.replaceAll(/^["']|["']$/g, "") ?? "";
      attrs.set(key, {
        raw: attr[1],
        value,
        bound: attr[1] !== key,
        index: tag.index + 1 + name.length + attr.index,
      });
    }
    const component = /^[A-Z]|-/.test(name) ? pascal(name) : undefined;

    if (component && removed.components[component]) {
      const { use, docs } = removed.components[component];
      report(
        tag.index,
        "removed-component",
        "error",
        `\`${component}\` no longer exists. Write ${use} (\`roku docs ${docs}\`).`,
      );
      continue;
    }
    const old =
      component &&
      /^R[A-Z]/.test(component) &&
      !componentNames.has(component) &&
      !declaresName(script, component)
        ? legacyUse(component.slice(1))
        : undefined;
    if (old) {
      report(
        tag.index,
        "removed-component",
        "error",
        `\`${component}\` is from before 1.0. Use ${old} (\`roku docs migration\`).`,
      );
      continue;
    }
    if (component && removed.props[component]) {
      for (const [key, attr] of attrs) {
        const prop = camel(key.replace(/^v-model:/, ""));
        const replacement = removed.props[component][prop];
        if (replacement) {
          report(
            attr.index,
            "removed-prop",
            "error",
            `\`${component}\` has no prop \`${prop}\`. It is \`${replacement}\` now: write \`${attr.raw.replace(key.replace(/^v-model:/, ""), replacement)}="…"\` (\`roku docs ${component}\`).`,
          );
        }
      }
      continue;
    }
    if (!htmlTags.has(name)) {
      continue;
    }

    if (name === "select") {
      report(
        tag.index,
        "native-select",
        "error",
        attrs.has("multiple")
          ? "A native `<select multiple>`. Use `RMultiSelect` with `options` and `v-model` (`roku docs RMultiSelect`)."
          : "A native `<select>`. Use `RSelect` with `options` and `v-model`; `group` on the options puts them under headings (`roku docs RSelect`).",
      );
    }
    if (name === "datalist") {
      report(
        tag.index,
        "native-datalist",
        "error",
        "A `<datalist>`. Use `RCombobox`, a field that offers its `options` (`roku docs RCombobox`).",
      );
    }
    if (name === "input" && attrs.has("list")) {
      report(
        attrs.get("list").index,
        "native-datalist",
        "error",
        "An `<input list>` offers the values of a `<datalist>`. Use `RCombobox` with `options` and `v-model` (`roku docs RCombobox`).",
      );
    }
    if (name === "input" && attrs.has("type")) {
      const { value, bound, index } = attrs.get("type");
      const password = bound ? /(["'`])password\1/.test(value) : value === "password";
      if (!bound && value === "number") {
        report(
          index,
          "native-field",
          "warning",
          'An `<input type="number">` changes under the scroll wheel and hands back a string. Use `RNumberField` (`roku docs RNumberField`).',
        );
      }
      if (!bound && value === "date") {
        report(
          index,
          "native-field",
          "warning",
          'An `<input type="date">` opens the calendar of the system. Use `RDatePicker`, which holds the same `YYYY-MM-DD` string (`roku docs RDatePicker`).',
        );
      }
      if (!bound && value === "time") {
        report(
          index,
          "native-field",
          "warning",
          'An `<input type="time">` is drawn and stepped by each browser in its own way. Use `RTimeField`, which holds the same `HH:MM` string (`roku docs RTimeField`).',
        );
      }
      // The password of the app's own account is for the browser's password manager to fill.
      const account = /^(?:current|new)-password$/.test(attrs.get("autocomplete")?.value ?? "");
      if (password && !account) {
        report(
          index,
          "native-secret",
          "warning",
          'A password field for a secret of a service (an API key, a token). Use `RSecretField`, which never reads back what is kept and has the button that shows it (`roku docs RSecretField`). For the password of the app\'s own account, mark it `autocomplete="current-password"` or `"new-password"`.',
        );
      }
    }
    if (
      attrs.has("title") &&
      !titledTags.has(name) &&
      !(name === "input" && attrs.has("pattern"))
    ) {
      const { raw, value, bound, index } = attrs.get("title");
      if (value.trim() !== "") {
        const short = value.length <= 60 && !/[\n`]/.test(value);
        const directive = short
          ? bound
            ? `v-tooltip="${value}"`
            : `v-tooltip="'${value.replaceAll("'", String.raw`\'`)}'"`
          : `v-tooltip="…"`;
        const given = short ? "" : ` with the same ${bound ? "expression" : "text"}`;
        const button =
          name === "button"
            ? ' A button with only an icon is `<RButton icon="…" label="…" />`, which shows its `label` this way.'
            : "";
        report(
          index,
          "native-title",
          "warning",
          `\`${raw}\` on \`<${name}>\` shows the browser's own tooltip: slow, unstyled, never on touch or from the keyboard. Write \`${directive}\`${given} (import \`vTooltip\`; \`roku docs composables\`).${button}`,
        );
      }
    }
  }
}

function checkScript(script, report) {
  for (const match of script.matchAll(dialogPattern)) {
    const name = match[1];
    const global = !match[0].startsWith(name);
    if (!global) {
      if (declaresName(script, name)) {
        continue;
      }
      // A method that has the name (`confirm() { … }`, `confirm(): void`) is not a call.
      const after = script
        .slice(closingParen(script, match.index + match[0].length - 1))
        .match(/^\s*(\S)/)?.[1];
      const before = script.slice(0, match.index).match(/(\S)\s*$/)?.[1];
      if (after === "{" || (after === ":" && /^$|[{},;]/.test(before ?? ""))) {
        continue;
      }
    }
    report(
      match.index,
      "native-dialog",
      "error",
      `\`${match[0].replace(/\s*\($/, "").replaceAll(/\s/g, "")}()\` opens the browser's own dialog. ${dialogUse[name]}`,
    );
  }
}

const classPattern =
  /(?<![\w-])([a-z][a-z0-9]*(?:-[a-z0-9]+)*)((?:__[a-z0-9]+(?:-[a-z0-9]+)*)?(?:--[a-z0-9]+(?:-[a-z0-9]+)*)?)(?![\w-])/g;
const varPattern = /var\(\s*(--[\w-]+)\s*([,)])/g;
const colorPattern =
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/gi;

function checkFile(file, text, declared, ownClasses, problems) {
  const found = [];
  const lineStarts = [0, ...[...text.matchAll(/\n/g)].map((match) => match.index + 1)];
  const lines = text.split("\n");

  function report(index, rule, severity, message) {
    let line = lineStarts.findLastIndex((start) => start <= index);
    if (line === -1) {
      line = 0;
    }
    if (lines[line].includes("roku-ignore")) {
      return;
    }
    found.push({
      file,
      line: line + 1,
      column: index - lineStarts[line] + 1,
      rule,
      severity,
      message,
    });
  }

  for (const match of text.matchAll(classPattern)) {
    const [name, block, rest] = match;
    if (!rest || !blocks.has(block) || classNames.has(name)) {
      continue;
    }
    if (ownClasses.has(name)) {
      report(
        match.index,
        "extended-class",
        "warning",
        `\`.${name}\` adds to the Roku UI block \`.${block}\` from the app's own stylesheet. Give it a name of its own, so the block stays what the docs say it is.`,
      );
      continue;
    }
    const members = manifest.classes
      .filter((entry) => entry.block === block && entry.kind !== "block")
      .map((entry) => entry.name);
    const hint =
      members.length > 0
        ? `\`.${block}\` has: ${members.join(", ")}`
        : `\`.${block}\` has no variants or parts`;
    report(match.index, "unknown-class", "error", `\`.${name}\` does not exist. ${hint}.`);
  }

  for (const match of text.matchAll(varPattern)) {
    const [, name, next] = match;
    // var(--x, fallback) says the property may be missing on purpose.
    if (next === "," || tokenNames.has(name) || declared.has(name) || /^--(?:un|tw)-/.test(name)) {
      continue;
    }
    const close = nearest(name, tokenNames);
    report(
      match.index,
      "unknown-token",
      "error",
      `\`${name}\` is not a Roku UI token and nothing here defines it.${close ? ` Did you mean \`${close}\`?` : ""}`,
    );
  }

  for (const [start, end] of styleRanges(file, text)) {
    for (const match of text.slice(start, end).matchAll(colorPattern)) {
      const index = start + match.index;
      const line = lineStarts.findLastIndex((lineStart) => lineStart <= index);
      // Defining a custom property is how an app themes: that is where colours belong.
      if (
        /^\s*--[\w-]+\s*:/.test(lines[line]) ||
        /--[\w-]+\s*:[^;]*$/.test(text.slice(lineStarts[line], index))
      ) {
        continue;
      }
      report(
        index,
        "raw-color",
        "warning",
        `A colour written by hand (\`${match[0].replace(/\($/, "(…)")}\`). Use a token, or define one for it.`,
      );
    }
    checkAccents(text, start, end, report);
    for (const match of text.slice(start, end).matchAll(weightPattern)) {
      report(
        start + match.index,
        "heavy-weight",
        "warning",
        weightMessage(match[0].replaceAll(/\s+/g, " ")),
      );
    }
  }

  const { markup, script } = sections(file, text);
  checkMarkup(markup, script, report);
  checkImports(text, script, report);
  checkScript(script, report);
  problems.push(...found.sort((a, b) => a.line - b.line || a.column - b.column));
}

/** The selector of the rule a declaration at `index` sits in, from the last `{` before it. */
function preludeAt(text, index) {
  const open = text.lastIndexOf("{", index);
  const before = text.lastIndexOf("}", open);
  return open === -1 ? "" : text.slice(before + 1, open);
}

/** An --accent the app sets: does text on it, and it on the page, read in the scheme of its rule? */
function checkAccents(text, start, end, report) {
  for (const match of text.slice(start, end).matchAll(/--accent\s*:\s*([^;}"]+)/g)) {
    const color = parse(match[1]);
    if (!color) {
      continue;
    }
    const index = start + match.index;
    const prelude = preludeAt(text, index);
    const scheme = /light/.test(prelude) ? "light" : "dark";
    // An --accent-contrast set beside it is the text on it.
    const body = text.slice(text.lastIndexOf("{", index), text.indexOf("}", index));
    const ink = parse(body.match(/--accent-contrast\s*:\s*([^;}"]+)/)?.[1] ?? "");
    const score = judge(color, scheme, ink);
    if (score.text < needs.text || score.mark < needs.mark) {
      report(
        index,
        "low-contrast",
        "warning",
        `In ${scheme}, \`--accent: ${match[1].trim()}\` has text on it at ${score.text.toFixed(1)}:1 (needs ${needs.text}) and stands on the page at ${score.mark.toFixed(1)}:1 (needs ${needs.mark}). \`roku theme '${match[1].trim()}'\` makes one for each scheme that reads.`,
      );
    }
  }
}

function runTheme(args) {
  const tint = args.includes("--tint");
  const written = args.filter((arg) => !arg.startsWith("--")).join(" ");
  const seed = parse(written);
  if (!seed) {
    console.error(`roku theme: not a colour: "${written}". Give #hex, rgb(r g b) or oklch(l c h).`);
    return 2;
  }
  const made = accentFor(seed);
  const line = (scheme) => {
    const score = judge(made[scheme], scheme);
    return `text on it ${score.text.toFixed(1)}:1, on the page ${score.mark.toFixed(1)}:1`;
  };
  const greys = tint ? `\n  --neutral-hue: ${seed.h.toFixed(0)};\n  --neutral-chroma: 3;` : "";
  process.stdout.write(`/* The accent made from ${written}. Load after the Roku UI tokens.
   dark: ${line("dark")}; light: ${line("light")}. */
:root {
  --accent: ${toCss(made.dark)};${greys}
}

:root[data-scheme='light'] {
  --accent: ${toCss(made.light)};
}
`);
  return 0;
}

function runCheck(args) {
  const flags = new Set(args.filter((arg) => arg.startsWith("--")));
  const targets = args.filter((arg) => !arg.startsWith("--"));
  const roots = (targets.length > 0 ? targets : ["src"]).map((target) => path.resolve(target));
  const files = [];
  for (const target of roots) {
    if (!existsSync(target)) {
      console.error(`roku check: no such path: ${target}`);
      return 2;
    }
    walk(target, files);
  }

  const texts = new Map(
    files.map((file) => [file, readFileSync(file, "utf8").replaceAll("\r\n", "\n")]),
  );
  // A custom property counts as the app's own when it is written anywhere outside var(…):
  // declared in CSS, set from script, bound in a style object.
  const declared = new Set();
  for (const text of texts.values()) {
    for (const match of text.matchAll(/(?<!var\(\s*)(?<![\w-])(--[a-z][\w-]*)/gi)) {
      declared.add(match[1]);
    }
  }

  // A class the app's own stylesheets define.
  const ownClasses = new Set();
  for (const [file, text] of texts) {
    for (const [start, end] of styleRanges(file, text)) {
      for (const match of text.slice(start, end).matchAll(/\.([a-z][\w-]*)/gi)) {
        ownClasses.add(match[1]);
      }
    }
  }

  const problems = [];
  for (const [file, text] of texts) {
    checkFile(file, text, declared, ownClasses, problems);
  }

  const errors = problems.filter((problem) => problem.severity === "error").length;
  const warnings = problems.length - errors;
  if (flags.has("--json")) {
    process.stdout.write(
      `${JSON.stringify(
        problems.map((problem) => ({
          ...problem,
          file: path.relative(process.cwd(), problem.file).replaceAll("\\", "/"),
        })),
        null,
        2,
      )}\n`,
    );
  } else {
    for (const problem of problems) {
      const where = `${path.relative(process.cwd(), problem.file).replaceAll("\\", "/")}:${problem.line}:${problem.column}`;
      process.stdout.write(
        `${where}  ${problem.severity}  ${problem.message}  (${problem.rule})\n`,
      );
    }
    process.stdout.write(
      `${files.length} files checked: ${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"}\n`,
    );
  }
  return errors > 0 || (flags.has("--strict") && warnings > 0) ? 1 : 0;
}

// ---------------------------------------------------------------------------
// docs
// ---------------------------------------------------------------------------

function runDocs(args) {
  const name = args[0];
  if (!name) {
    process.stdout.write(readFileSync(path.join(root, "llms.txt"), "utf8"));
    return 0;
  }
  const candidates = [
    `docs/components/${name}.md`,
    `docs/components/R${name[0].toUpperCase()}${name.slice(1)}.md`,
    `docs/${name.toLowerCase()}.md`,
    `docs/reference/${name.toLowerCase()}.md`,
  ];
  const found = candidates.find((candidate) => existsSync(path.join(root, candidate)));
  if (!found) {
    console.error(`roku docs: no page named "${name}". Run \`roku docs\` for the index.`);
    return 2;
  }
  process.stdout.write(readFileSync(path.join(root, found), "utf8"));
  return 0;
}

/** Runs a command, writes what it prints, and returns the exit code. */
export function main([command, ...rest]) {
  switch (command) {
    case "check": {
      return runCheck(rest);
    }
    case "docs": {
      return runDocs(rest);
    }
    case "theme": {
      return runTheme(rest);
    }
    default: {
      process.stdout.write(help);
      return command && command !== "--help" && command !== "help" ? 2 : 0;
    }
  }
}
