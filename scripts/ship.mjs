// Puts what a framework package shares in its own dist, so an app installs that
// package alone. Run in the package, last in its build:
//
// - what packages/css has built: the stylesheets and the UnoCSS preset;
// - what packages/core has built, in dist/core. A bundle has the code of the
//   core in it already; the type declarations, and the source the Solid package
//   ships, still name `@roku-ui/core`, which is not published, so they are
//   pointed at the copy.
//
// They are copied, not dependencies: a `workspace:` range in package.json would
// be published as written.
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const packages = path.join(import.meta.dirname, "../packages");
const dist = path.join(process.cwd(), "dist");

const files = readdirSync(dist, { recursive: true }).filter((file) =>
  /\.(?:d\.ts|jsx?)$/.test(file),
);
/** Whether any code, and not only a type, takes the core from outside. */
let needsCode = false;

for (const file of files) {
  const target = path.join(dist, file);
  const source = readFileSync(target, "utf8");
  if (!/(['"])@roku-ui\/core\1/.test(source)) {
    continue;
  }
  needsCode ||= !file.endsWith(".d.ts");
  const core = path
    .relative(path.dirname(target), path.join(dist, "core/index"))
    .replaceAll("\\", "/");
  writeFileSync(
    target,
    source.replaceAll(
      /(['"])@roku-ui\/core\1/g,
      `$1${core.startsWith(".") ? core : `./${core}`}$1`,
    ),
  );
}

cpSync(path.join(packages, "css/dist"), dist, { recursive: true });
cpSync(path.join(packages, "core/dist"), path.join(dist, "core"), {
  recursive: true,
  filter: (from) => needsCode || !from.endsWith(".js"),
});
