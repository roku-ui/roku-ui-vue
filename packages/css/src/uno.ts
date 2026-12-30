// The optional UnoCSS side of Roku UI: `presets: [presetRoku(), presetWind4()]`.
// The library works without UnoCSS; this is for apps that use it for layout
// utilities and icons.
//
// It adds two things:
// - Colours named after the tokens, so a utility reads like the token it uses:
//   `bg-surface-2`, `bg-fill-hover`, `text-text-2`, `border-line`, `text-danger`.
// - The Jannchie icon set as `i-jannchie-<name>` (2px strokes) and
//   `i-jannchie-fill-<name>` (solid shapes). Needs @jannchie/iconify-json.
//
// Radii and fonts need no mapping: load tokens.css after the utilities and its
// --radius-* / --font-* replace the preset's, so `rounded-md` and `font-mono`
// already follow the design.
//
// It also puts the reset of presetWind4 (the `base` layer of UnoCSS) in the
// cascade layer `roku.reset`, below the classes, which are in `roku`. Left
// outside a layer, the reset would win over every class. The utilities and
// the theme variables stay outside any layer, so they win over a class. An app
// that sets `outputToCssLayers` itself keeps its own setting.
import type { Preset } from "unocss";
import { presetIcons } from "unocss";

interface IconSet {
  icons: Record<string, object>;
}

// Jannchie Icons leave a wide margin on the 24 grid; cropping it draws the
// glyph about 12% larger in the same box.
function crop<T extends IconSet>(set: T): T {
  return { ...set, left: 1.25, top: 1.25, width: 21.5, height: 21.5 };
}

function token(name: string): string {
  return `var(--${name})`;
}

/** Colour utilities, keyed the way the tokens are named. */
export const colors = {
  bg: token("bg"),
  surface: {
    DEFAULT: token("surface"),
    2: token("surface-2"),
    3: token("surface-3"),
    4: token("surface-4"),
  },
  pop: token("pop"),
  scrim: token("scrim"),
  fill: {
    DEFAULT: token("fill"),
    hover: token("fill-hover"),
    active: token("fill-active"),
  },
  groove: token("groove"),
  placeholder: token("placeholder"),
  line: {
    DEFAULT: token("line"),
    2: token("line-2"),
    3: token("line-3"),
  },
  text: {
    DEFAULT: token("text"),
    2: token("text-2"),
    3: token("text-3"),
    disabled: token("text-disabled"),
  },
  accent: {
    DEFAULT: token("accent"),
    hover: token("accent-hover"),
    contrast: token("accent-contrast"),
  },
  danger: { DEFAULT: token("danger"), soft: token("danger-soft") },
  success: { DEFAULT: token("success"), soft: token("success-soft") },
  warning: { DEFAULT: token("warning"), soft: token("warning-soft") },
  info: { DEFAULT: token("info"), soft: token("info-soft") },
} as const;

export interface PresetRokuOptions {
  /** Register the Jannchie icon collections. Turn off when the app brings its own icons. Defaults to true. */
  icons?: boolean;
}

export function presetRoku(options: PresetRokuOptions = {}): Preset {
  const presets =
    options.icons === false
      ? []
      : [
          presetIcons({
            collections: {
              // Node loads a JSON module only when the import says it is one.
              jannchie: () =>
                import("@jannchie/iconify-json/bold.json", { with: { type: "json" } }).then((m) =>
                  crop(m.default),
                ),
              "jannchie-fill": () =>
                import("@jannchie/iconify-json/fill-bold.json", { with: { type: "json" } }).then(
                  (m) => crop(m.default),
                ),
            },
            extraProperties: {
              display: "inline-block",
              "vertical-align": "middle",
            },
          }),
        ];
  return {
    name: "@roku-ui/vue",
    presets,
    theme: { colors },
    configResolved(config) {
      config.outputToCssLayers ??= {
        cssLayerName: (layer) => (layer === "base" ? "roku.reset" : null),
      };
    },
  };
}

export default presetRoku;
