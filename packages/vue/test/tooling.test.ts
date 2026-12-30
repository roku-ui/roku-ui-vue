// @vitest-environment node
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGenerator, presetWind4 } from "unocss";
import { afterAll, describe, expect, it, vi } from "vitest";
import { presetRoku } from "../../css/src/uno";
import { main } from "../bin/cli.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(readFileSync(path.join(root, "manifest.json"), "utf8")) as {
  tokens: Array<{ name: string; description: string; group: string }>;
  classes: Array<{ name: string; description: string }>;
  components: Array<{
    name: string;
    description: string;
    props: Array<{ name: string; description: string }>;
  }>;
};

function run(script: string, args: string[], cwd = root) {
  const result = spawnSync(process.execPath, [path.join(root, script), ...args], {
    cwd,
    encoding: "utf8",
  });
  return { status: result.status, out: result.stdout + result.stderr };
}

/** The `roku` command, in this process: starting Node for each case made the suite slow, and time out on a busy machine. */
function roku(...args: string[]) {
  let out = "";
  const write = vi.spyOn(process.stdout, "write").mockImplementation((text) => {
    out += String(text);
    return true;
  });
  const error = vi.spyOn(console, "error").mockImplementation((text) => {
    out += `${text}\n`;
  });
  try {
    return { status: main(args), out };
  } finally {
    write.mockRestore();
    error.mockRestore();
  }
}

describe("the generated docs", () => {
  it("are up to date with the sources", () => {
    const result = run("scripts/manifest.mjs", ["--check"]);
    expect(result.out).not.toContain("Out of date");
    expect(result.status).toBe(0);
  }, 120_000);

  it("say when to use every class and every token", () => {
    // Chart colours are a numbered series: the group says what they are.
    const silentTokens = manifest.tokens.filter(
      (token) => !token.description && token.group !== "Charts",
    );
    expect(silentTokens.map((token) => token.name)).toEqual([]);
    const silentClasses = manifest.classes.filter((entry) => !entry.description);
    expect(silentClasses.map((entry) => entry.name)).toEqual([]);
  });

  it("describe every component and every prop", () => {
    for (const component of manifest.components) {
      expect(component.description, component.name).not.toBe("");
      const silent = component.props
        .filter((prop) => !prop.description)
        .map((prop) => `${component.name}.${prop.name}`);
      expect(silent).toEqual([]);
    }
  });

  it("index every component page in llms.txt", () => {
    const index = readFileSync(path.join(root, "llms.txt"), "utf8");
    for (const component of manifest.components) {
      expect(index).toContain(`docs/components/${component.name}.md`);
    }
  });
});

/** The declarations of the rule written exactly as `selector` in components.css. */
function declarations(selector: string): string {
  const css = readFileSync(path.join(root, "../css/src/components.css"), "utf8");
  const start = css.indexOf(`\n${selector} {`);
  expect(start, selector).not.toBe(-1);
  return css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start)).trim();
}

describe("the form controls", () => {
  it("mark an invalid value the same way on a field and on the button of a select", () => {
    expect(declarations('.select-trigger[aria-invalid="true"]')).toBe(
      declarations('.input[aria-invalid="true"]'),
    );
  });

  it("have a large size of the same height on a field and on the button of a select", () => {
    expect(declarations(".input--lg")).toContain("2.25rem");
    expect(declarations(".select-trigger--lg")).toContain("height: 2.25rem");
  });
});

describe("roku check", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "roku-check-"));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  function check(files: Record<string, string>, args: string[] = []) {
    const src = path.join(dir, `case-${Math.random().toString(36).slice(2)}`);
    mkdirSync(src, { recursive: true });
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(path.join(src, name), content);
    }
    const result = roku("check", src, "--json", ...args);
    return {
      status: result.status,
      problems: JSON.parse(result.out) as Array<{
        rule: string;
        severity: string;
        line: number;
        message: string;
      }>,
    };
  }

  it("passes code that uses what exists", () => {
    const result = check({
      "Page.vue": `<template>
  <button class="btn btn--primary btn--sm" :class="{ 'is-active': on }">Save</button>
  <div class="dialog__footer my-card my-card--wide" />
</template>
<style scoped>
.my-card { background: var(--surface-2); border-radius: var(--radius-lg); color: var(--mine, red); }
.my-card--wide { --my-gap: 1rem; gap: var(--my-gap); }
</style>
`,
    });
    expect(result.problems).toEqual([]);
    expect(result.status).toBe(0);
  });

  it("reports an accent that text on it or the page under it does not read on, in the scheme of its rule", () => {
    const result = check({
      "theme.css": `:root {
  --accent: #3a3a7a;
}
:root[data-scheme='light'] {
  --accent: #3a3a7a;
}
.preview {
  --accent: oklch(0.72 0.15 255);
}
`,
    });
    expect(result.problems.map((problem) => [problem.rule, problem.line])).toEqual([
      ["low-contrast", 2],
    ]);
    expect(result.problems[0]!.message).toContain("roku theme");
  });

  it("makes an accent for each scheme from one colour", () => {
    const result = roku("theme", "#ffd400");
    expect(result.status).toBe(0);
    expect(result.out).toMatch(/:root \{\n {2}--accent: oklch\([\d. ]+\);\n\}/);
    expect(result.out).toContain(`:root[data-scheme='light']`);
    expect(roku("theme", "nope").status).toBe(2);
  });

  it("reports a variant or part that does not exist, and lists the ones that do", () => {
    const result = check({
      "Page.vue": `<template>\n  <button class="btn btn--large">Save</button>\n  <div class="dialog__content" />\n</template>\n`,
    });
    expect(result.status).toBe(1);
    expect(result.problems.map((problem) => [problem.rule, problem.line])).toEqual([
      ["unknown-class", 2],
      ["unknown-class", 3],
    ]);
    expect(result.problems[0]!.message).toContain("btn--primary");
  });

  it("reports a token that does not exist, with the nearest one", () => {
    const result = check({ "a.css": `.card { color: var(--text-4); }\n` });
    expect(result.status).toBe(1);
    expect(result.problems[0]).toMatchObject({ rule: "unknown-token", severity: "error" });
    expect(result.problems[0]!.message).toContain("--text-");
  });

  it("accepts a custom property the app defines anywhere", () => {
    const result = check({
      "a.css": `.card { color: var(--brand); }\n`,
      "theme.ts": `document.documentElement.style.setProperty('--brand', value)\n`,
    });
    expect(result.problems).toEqual([]);
  });

  it("warns about a colour written by hand, but not in the definition of a custom property", () => {
    const result = check({
      "a.css": `:root { --brand: #7c9cff; }\n.card { color: #fff; background: rgb(0 0 0 / 50%); }\n`,
    });
    expect(result.status).toBe(0);
    expect(
      result.problems.map((problem) => [problem.rule, problem.severity, problem.line]),
    ).toEqual([
      ["raw-color", "warning", 2],
      ["raw-color", "warning", 2],
    ]);
    expect(check({ "a.css": `.card { color: #fff; }\n` }, ["--strict"]).status).toBe(1);
  });

  it("warns when the app adds to a block of the library", () => {
    const result = check({ "a.css": `.btn--huge { height: 3rem; }\n` });
    expect(result.problems.map((problem) => problem.rule)).toEqual(["extended-class"]);
  });

  it("skips a line marked roku-ignore", () => {
    const result = check({
      "a.css": `.video { background: #000; /* roku-ignore: letterbox */ }\n`,
    });
    expect(result.problems).toEqual([]);
  });

  function rules(result: ReturnType<typeof check>) {
    return result.problems.map((problem) => [problem.rule, problem.line]);
  }

  it("reports a native select, and names the component to use", () => {
    const result = check({
      "Page.vue": `<template>\n  <select v-model="a" />\n  <select multiple />\n</template>\n`,
    });
    expect(result.status).toBe(1);
    expect(rules(result)).toEqual([
      ["native-select", 2],
      ["native-select", 3],
    ]);
    expect(result.problems[0]!.message).toContain("roku docs RSelect");
    expect(result.problems[1]!.message).toContain("RMultiSelect");
  });

  it("does not take a component named like an element, a comment or an ignored line for one", () => {
    const result = check({
      "Page.vue": `<template>
  <!-- never a <select> or a <datalist> -->
  <Select v-model="a" title="Pick" />
  <r-select v-model="a" :options="o" label="Pick" />
  <select v-model="a" /> <!-- roku-ignore: shows the native control -->
</template>
`,
      "page.html": `<script>const html = '<select></select>'</script>\n`,
    });
    expect(result.problems).toEqual([]);
  });

  it("reports a datalist and the field that uses one", () => {
    const result = check({
      "Page.vue": `<template>\n  <input list="cities">\n  <datalist id="cities" />\n</template>\n`,
    });
    expect(rules(result)).toEqual([
      ["native-datalist", 2],
      ["native-datalist", 3],
    ]);
    expect(result.problems[0]!.message).toContain("RCombobox");
  });

  it("warns about a title on an html element, and writes the tooltip for it", () => {
    const result = check({
      "Page.vue": `<template>\n  <span title="Saved">x</span>\n  <button :title="t('close')" />\n</template>\n`,
    });
    expect(result.status).toBe(0);
    expect(rules(result)).toEqual([
      ["native-title", 2],
      ["native-title", 3],
    ]);
    expect(result.problems[0]!.message).toContain(`v-tooltip="'Saved'"`);
    expect(result.problems[1]!.message).toContain("RButton");
  });

  it("leaves a title that is a prop or not a tooltip", () => {
    const result = check({
      "Page.vue": String.raw`<template>
  <RDialog v-model:open="open" title="Edit">
    <AppCard :title="name" />
    <component :is="tag" title="x" />
    <abbr title="HyperText Markup Language">HTML</abbr>
    <iframe src="/v" title="Video" />
    <svg><title>Logo</title></svg>
    <input pattern="\d+" title="Digits only">
  </RDialog>
</template>
`,
    });
    expect(result.problems).toEqual([]);
  });

  it("reports the browser's dialogs", () => {
    const result = check({
      "a.ts": `if (!window.confirm('Sure?')) {\n  alert('Gone')\n}\nconst name = prompt('Name')\n`,
    });
    expect(result.status).toBe(1);
    expect(rules(result)).toEqual([
      ["native-dialog", 1],
      ["native-dialog", 2],
      ["native-dialog", 4],
    ]);
    expect(result.problems[0]!.message).toContain("useConfirm");
    expect(result.problems[1]!.message).toContain("useToast");
  });

  it("leaves a confirm the file declares, and dialogs in comments, strings and methods", () => {
    const result = check({
      "Page.vue": `<script setup lang="ts">
import { useConfirm } from '@roku-ui/vue'
const { confirm } = useConfirm()
async function remove() {
  if (await confirm({ title: 'Delete this?', danger: true })) emit('confirm')
}
// window.confirm('in a comment')
const help = 'call alert("x") to'
</script>
`,
      "b.ts": `import { prompt } from './prompt'\nexport const ask = () => prompt({ title: 'Name' })\nconst api = {\n  alert(text: string) { return text },\n}\nclass Box { confirm(): void {} }\nbox.alert('x')\n`,
    });
    expect(result.problems).toEqual([]);
  });

  it("warns about a password field for a secret, not for the password of the account", () => {
    const result = check({
      "Page.vue": `<template>
  <input v-model="key" type="password">
  <input :type="shown ? 'text' : 'password'">
  <input v-model="password" type="password" autocomplete="current-password">
</template>
`,
    });
    expect(result.status).toBe(0);
    expect(rules(result)).toEqual([
      ["native-secret", 2],
      ["native-secret", 3],
    ]);
    expect(result.problems[0]!.message).toContain("RSecretField");
  });

  it("reports a component or a prop that no longer exists, with what replaced it", () => {
    const result = check({
      "Page.vue": `<template>
  <RIconButton icon="i-x" label="Close" />
  <r-copy-button text="x" label="Copy" />
  <RTabs v-model="tab" :tabs="items" />
  <RTabs v-model="tab" :options="items" title="Parts" />
</template>
`,
    });
    expect(result.status).toBe(1);
    expect(rules(result)).toEqual([
      ["removed-component", 2],
      ["removed-component", 3],
      ["removed-prop", 4],
    ]);
    expect(result.problems[0]!.message).toContain("RButton");
    expect(result.problems[2]!.message).toContain(':options="…"');
  });

  it("reports what the library had before 1.0, but not an app component of the same name", () => {
    const result = check({
      "Page.vue": `<script setup lang="ts">
import { Btn, RButton, TextField as Field } from '@roku-ui/vue'
import { Image } from './own'
import RTag from './RTag.vue'
</script>
<template>
  <Btn>Go</Btn>
  <Image />
  <RTag />
  <RCalendarInput />
</template>
`,
      "uno.config.ts": `// import { rokuPreset } from '@roku-ui/preset'\nimport { rokuPreset } from '@roku-ui/preset'\n`,
    });
    expect(rules(result)).toEqual([
      ["removed-component", 2],
      ["removed-component", 2],
      ["removed-component", 10],
      ["removed-component", 2],
    ]);
    expect(result.problems[0]!.message).toContain("RButton");
    expect(result.problems[2]!.message).toContain("RDatePicker");
  });

  it("warns about a native number, date and time field", () => {
    const result = check({
      "Page.vue": `<template>\n  <input type="number">\n  <input type="date">\n  <input type="time">\n  <input type="text">\n</template>\n`,
    });
    expect(rules(result)).toEqual([
      ["native-field", 2],
      ["native-field", 3],
      ["native-field", 4],
    ]);
  });

  it("warns about a weight above 500", () => {
    const result = check({
      "Page.vue": `<template>\n  <b class="font-semibold">x</b>\n  <i class="font-medium" />\n</template>\n<style>\n.a { font-weight: 700; }\n.b { font-weight: 500; }\n</style>\n`,
    });
    expect(rules(result)).toEqual([
      ["heavy-weight", 2],
      ["heavy-weight", 6],
    ]);
  });

  it("finds nothing in the playground", () => {
    const result = run("bin/roku.mjs", ["check", "playground", "--strict"]);
    expect(result.out).toContain("0 errors, 0 warnings");
    expect(result.status).toBe(0);
  });

  it("prints a page of the docs", () => {
    expect(roku("docs", "RDialog").out).toContain("# RDialog");
    expect(roku("docs", "rules").out).toContain("# Rules");
    expect(roku("docs").out).toContain("# Roku UI");
    expect(roku("docs", "nope").status).toBe(2);
  });
});

describe("uno preset", () => {
  it("names colour utilities after the tokens", async () => {
    const uno = await createGenerator({ presets: [presetRoku({ icons: false }), presetWind4()] });
    const { css, matched } = await uno.generate(
      "bg-fill-hover text-text-2 border-line bg-surface-2 text-danger bg-accent",
      { preflights: false },
    );
    expect([...matched].sort()).toEqual([
      "bg-accent",
      "bg-fill-hover",
      "bg-surface-2",
      "border-line",
      "text-danger",
      "text-text-2",
    ]);
    expect(css).toContain("var(--fill-hover)");
    expect(css).toContain("var(--text-2)");
    expect(css).toContain("var(--surface-2)");
  });

  it("puts the reset below the classes and leaves the utilities outside any layer", async () => {
    const uno = await createGenerator({ presets: [presetRoku({ icons: false }), presetWind4()] });
    const { css } = await uno.generate("resize-none rounded-md", { preflights: true });
    const reset = css.match(/@layer roku\.reset\s*\{([\s\S]*?)\n\}/);
    expect(reset?.[1]).toMatch(/box-sizing:\s*border-box/);
    const outside = css.replaceAll(/@layer [\w.]+\s*\{[\s\S]*?\n\}/g, "");
    expect(outside).toMatch(/\.resize-none\s*\{/);
    expect(outside).toContain("--radius-md:");
    expect(css).not.toMatch(/@layer (?!roku\.reset)[\w.]+\s*\{/);
  });

  it("leaves the cascade layers to an app that sets them", async () => {
    const uno = await createGenerator({
      presets: [presetRoku({ icons: false }), presetWind4()],
      outputToCssLayers: false,
    });
    const { css } = await uno.generate("resize-none", { preflights: true });
    expect(css).not.toContain("@layer");
  });
});
