// The colour arithmetic of the tokens, in JavaScript: what tokens.css derives
// from --accent, so `roku theme`, `roku check` and the tests can see the
// colours a browser will draw and how far apart they stand.

const linear = (c) => (c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c) => (c <= 0.003_130_8 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** sRGB channels 0–1 to OKLab. */
function rgbToOklab([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map(linear);
  const l = Math.cbrt(0.412_221_470_8 * lr + 0.536_332_536_3 * lg + 0.051_445_992_9 * lb);
  const m = Math.cbrt(0.211_903_498_2 * lr + 0.680_699_545_1 * lg + 0.107_396_956_6 * lb);
  const s = Math.cbrt(0.088_302_461_9 * lr + 0.281_718_837_6 * lg + 0.629_978_700_5 * lb);
  return [
    0.210_454_255_3 * l + 0.793_617_785 * m - 0.004_072_046_8 * s,
    1.977_998_495_1 * l - 2.428_592_205 * m + 0.450_593_709_9 * s,
    0.025_904_037_1 * l + 0.782_771_766_2 * m - 0.808_675_766 * s,
  ];
}

/** OKLab to sRGB channels, unclamped: a channel outside 0–1 is outside the gamut. */
function oklabToRgb([L, a, b]) {
  const l = (L + 0.396_337_777_4 * a + 0.215_803_757_3 * b) ** 3;
  const m = (L - 0.105_561_345_8 * a - 0.063_854_172_8 * b) ** 3;
  const s = (L - 0.089_484_177_5 * a - 1.291_485_548 * b) ** 3;
  return [
    4.076_741_662_1 * l - 3.307_711_591_3 * m + 0.230_969_929_2 * s,
    -1.268_438_004_6 * l + 2.609_757_401_1 * m - 0.341_319_396_5 * s,
    -0.004_196_086_3 * l - 0.703_418_614_7 * m + 1.707_614_701 * s,
  ].map(gamma);
}

/** An OKLCH colour as { l, c, h }. */
export function oklch(l, c, h) {
  return { l, c, h };
}

function toLab({ l, c, h }) {
  const angle = (h * Math.PI) / 180;
  return [l, c * Math.cos(angle), c * Math.sin(angle)];
}

function fromLab([l, a, b]) {
  return { l, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}

export function inGamut(color) {
  return oklabToRgb(toLab(color)).every((channel) => channel >= -1e-4 && channel <= 1 + 1e-4);
}

/** The colour with its chroma lowered until sRGB can show it. */
export function fit(color) {
  if (inGamut(color)) {
    return color;
  }
  let low = 0;
  let high = color.c;
  while (high - low > 1e-4) {
    const mid = (low + high) / 2;
    if (inGamut({ ...color, c: mid })) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return { ...color, c: low };
}

/**
 * A colour written in CSS, as OKLCH: #rgb, #rrggbb, rgb(r g b) or rgb(r, g, b),
 * oklch(l c h) with l as a number or a percentage. Undefined for anything else.
 */
export function parse(text) {
  const value = text.trim().toLowerCase();
  let hex = value.match(/^#([\da-f]{3}|[\da-f]{6})$/)?.[1];
  if (hex) {
    if (hex.length === 3) {
      hex = [...hex].map((digit) => digit + digit).join("");
    }
    return fromLab(
      rgbToOklab([0, 2, 4].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)),
    );
  }
  const rgb = value.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/][^)]*)?\)$/);
  if (rgb) {
    return fromLab(rgbToOklab(rgb.slice(1, 4).map((channel) => Number(channel) / 255)));
  }
  const lch = value.match(
    /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?\s*(?:\/[^)]*)?\)$/,
  );
  if (lch) {
    return { l: Number(lch[1]) / (lch[2] ? 100 : 1), c: Number(lch[3]), h: Number(lch[4]) };
  }
}

export function toHex(color) {
  return `#${oklabToRgb(toLab(fit(color)))
    .map((channel) =>
      Math.round(Math.min(1, Math.max(0, channel)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export function toCss({ l, c, h }) {
  return `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`;
}

/** The WCAG 2 relative luminance. */
function luminance(color) {
  const [r, g, b] = oklabToRgb(toLab(fit(color))).map((channel) =>
    linear(Math.min(1, Math.max(0, channel))),
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG 2 contrast ratio of two colours. */
export function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** `color-mix(in oklab, a share, b)`. */
export function mix(a, share, b) {
  const [la, lb] = [toLab(a), toLab(b)];
  return fromLab(la.map((value, at) => value * share + lb[at] * (1 - share)));
}

/** Where the text on an accent turns from dark to light: OKLCH lightness. */
export const inkTurn = 0.6;

/** The surfaces and the derivations of tokens.css, by scheme. */
export const schemes = {
  dark: { surface: parse("#1d1d20"), bg: parse("#161618") },
  light: { surface: parse("#ffffff"), bg: parse("#f8f8fa") },
};

/** What tokens.css derives from an accent: the text on it and its hover. */
export function derive(accent, scheme) {
  const { surface } = schemes[scheme];
  return {
    contrast: accent.l < inkTurn ? oklch(0.985, 0, 0) : oklch(0.235, 0.0057, 286),
    hover: mix(accent, 0.9, surface),
  };
}

/** How an accent reads in a scheme: the text on it, and it as a mark (a bar, a ring) on the page. */
export function judge(accent, scheme, text) {
  const ink = text ?? derive(accent, scheme).contrast;
  return {
    text: contrast(accent, ink),
    mark: contrast(accent, schemes[scheme].surface),
  };
}

/** Text needs 4.5:1, a mark that shows where you are 3:1 (WCAG 1.4.3, 1.4.11). */
export const needs = { text: 4.5, mark: 3 };

/**
 * An accent for each scheme from one colour: its hue and chroma kept, its
 * lightness moved into the band where text on it and it on the page both read.
 */
export function accentFor(seed) {
  const band = { dark: [0.72, 0.84], light: [0.4, 0.55] };
  const out = {};
  for (const scheme of ["dark", "light"]) {
    const [low, high] = band[scheme];
    let color = fit({ ...seed, l: Math.min(high, Math.max(low, seed.l)) });
    // Darken in light, lighten in dark, until both read.
    for (let tries = 0; tries < 40; tries++) {
      const score = judge(color, scheme);
      if (score.text >= needs.text && score.mark >= needs.mark) {
        break;
      }
      color = fit({ ...seed, l: color.l + (scheme === "dark" ? 0.01 : -0.01) });
    }
    out[scheme] = color;
  }
  return out;
}
