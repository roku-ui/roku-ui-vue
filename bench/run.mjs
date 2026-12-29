// Times the suite on each framework package, in Chrome, on production builds.
//
//   pnpm build && pnpm bench                    all three, 10 rounds
//   pnpm bench --rounds 20 --only vue,solid
//   pnpm bench --work buttons,select            some of the work: buttons, sliders, select, toasts
//   pnpm bench --against vue=../other/packages/vue
//                                               another build of a package, beside this one
//
// `react+compiler` is the same app and the same package as `react`, the app
// built with the React Compiler. The package itself is not: the props a
// component takes with `...rest` are a new object each time, so nothing it keeps
// is used again, and it measured no faster.
//
// A round opens a fresh page for each app, in an order that turns, and runs the
// suite in it three times; the first run warms the page up and is left out. The
// table has the median. The machine decides the numbers: compare those of one
// run, never those of two. CHROME names the browser where it is not found.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { gzipSync } from "node:zlib";
import babel from "@rolldown/plugin-babel";
import solid from "@solidjs/vite-plugin";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import vue from "@vitejs/plugin-vue";
import { build } from "vite";

const root = import.meta.dirname;
const { values: options } = parseArgs({
  options: {
    rounds: { type: "string", default: "10" },
    only: { type: "string", default: "vue,react,react+compiler,solid" },
    work: { type: "string", default: "buttons,sliders,select,toasts" },
    against: { type: "string", multiple: true, default: [] },
  },
});

const apps = options.only
  .split(",")
  .filter(Boolean)
  .map((name) => ({ name }));
for (const other of options.against) {
  const [name, dir] = other.split("=");
  apps.push({
    name: `${name} at ${dir}`,
    build: name,
    alias: path.resolve(process.env.INIT_CWD ?? ".", dir),
  });
}

const out = mkdtempSync(path.join(tmpdir(), "roku-bench-"));
const plugins = {
  vue: () => [vue()],
  react: () => [react()],
  "react+compiler": () => [react(), babel({ presets: [reactCompilerPreset()] })],
  solid: () => [solid()],
};

/** Builds an app, and says what it weighs. */
async function buildApp({ name, build: variant = name, alias }, index) {
  const entry = variant.split("+")[0];
  const dir = path.join(out, String(index));
  await build({
    root,
    configFile: false,
    logLevel: "warn",
    plugins: plugins[variant](),
    resolve: {
      dedupe: ["vue", "react", "react-dom", "solid-js", "@solidjs/web"],
      alias: alias
        ? [
            {
              find: `@roku-ui/${entry}/style.css`,
              replacement: path.join(alias, "dist/style.css"),
            },
            { find: `@roku-ui/${entry}`, replacement: path.join(alias, "dist/index.js") },
          ]
        : [],
    },
    build: {
      outDir: dir,
      emptyOutDir: true,
      rollupOptions: {
        input: path.join(root, `apps/${entry}.${entry === "vue" ? "ts" : "tsx"}`),
        output: { entryFileNames: "app.js", assetFileNames: "app[extname]" },
      },
    },
  });
  return readdirSync(dir)
    .filter((file) => file.endsWith(".js"))
    .reduce((sum, file) => sum + gzipSync(readFileSync(path.join(dir, file))).length, 0);
}

function serve() {
  const types = { ".js": "text/javascript", ".css": "text/css" };
  const server = createServer((request, response) => {
    const [, app, file] = request.url.split("/");
    if (file) {
      response.setHeader("content-type", types[path.extname(file)] ?? "text/plain");
      response.end(readFileSync(path.join(out, app, file)));
      return;
    }
    response.setHeader("content-type", "text/html");
    response.end(
      `<!doctype html><link rel="stylesheet" href="/${app}/app.css"><div id="app"></div><script type="module" src="/${app}/app.js"></script>`,
    );
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

/** Chrome, spoken to over the DevTools protocol. */
async function launch() {
  const chrome = [
    process.env.CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((file) => file && existsSync(file));
  if (!chrome) {
    throw new Error("Chrome was not found: name it in CHROME.");
  }
  const profile = mkdtempSync(path.join(tmpdir(), "roku-chrome-"));
  const child = spawn(chrome, [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--window-size=1280,900",
    "about:blank",
  ]);
  const address = await new Promise((resolve, reject) => {
    child.stderr.on("data", (text) => {
      const found = String(text).match(/ws:\/\/\S+/);
      if (found) {
        resolve(found[0]);
      }
    });
    child.on("exit", () => reject(new Error("Chrome did not start.")));
  });
  const socket = new WebSocket(address);
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
  const waiting = new Map();
  let id = 0;
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  });
  async function send(method, params = {}, sessionId) {
    const answer = await new Promise((resolve) => {
      waiting.set(++id, resolve);
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
    if (answer.error) {
      throw new Error(`${method}: ${answer.error.message}`);
    }
    return answer.result;
  }
  /** Opens a page, runs an expression in it and closes it. */
  async function evaluate(url, expression) {
    const { targetId } = await send("Target.createTarget", { url });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const { result, exceptionDetails } = await send(
      "Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true },
      sessionId,
    );
    await send("Target.closeTarget", { targetId });
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    }
    return result.value;
  }
  async function close() {
    const gone = new Promise((resolve) => child.once("exit", resolve));
    await send("Browser.close");
    await gone;
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
  return { evaluate, close };
}

function median(numbers) {
  const sorted = numbers.toSorted((a, b) => a - b);
  return (
    (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2
  );
}

const sizes = [];
for (const [index, app] of apps.entries()) {
  sizes.push(await buildApp(app, index));
}
const server = await serve();
const chrome = await launch();
/** By app, then by what was timed: every run. */
const times = apps.map(() => ({}));
try {
  for (let round = 0; round < Number(options.rounds); round++) {
    for (let turn = 0; turn < apps.length; turn++) {
      const index = (round + turn) % apps.length;
      const runs = await chrome.evaluate(
        `http://127.0.0.1:${server.address().port}/${index}/`,
        `(async () => {
        while (!window.runSuite) await new Promise(resolve => setTimeout(resolve, 20))
        const runs = []
        for (let run = 0; run < 3; run++) runs.push(await window.runSuite(${JSON.stringify(options.work.split(","))}))
        return runs.slice(1)
      })()`,
      );
      for (const run of runs) {
        for (const [name, time] of Object.entries(run)) {
          (times[index][name] ??= []).push(time);
        }
      }
    }
  }
} finally {
  await chrome.close();
  server.close();
  rmSync(out, { recursive: true, force: true });
}

const names = apps.map((app) => app.name);
console.log(`Median milliseconds, ${Number(options.rounds) * 2} runs each\n`);
console.log(`| | ${names.join(" | ")} |`);
console.log(`|---|${names.map(() => "---:|").join("")}`);
for (const name of Object.keys(times[0])) {
  console.log(`| ${name} | ${times.map((app) => median(app[name]).toFixed(1)).join(" | ")} |`);
}
console.log(
  `| JavaScript of the app, gzip | ${sizes.map((size) => `${(size / 1024).toFixed(1)} kB`).join(" | ")} |`,
);
