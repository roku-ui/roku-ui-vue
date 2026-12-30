export interface Oklch {
  l: number;
  c: number;
  h: number;
}
export type Scheme = "dark" | "light";

export function oklch(l: number, c: number, h: number): Oklch;
export function inGamut(color: Oklch): boolean;
export function fit(color: Oklch): Oklch;
export function parse(text: string): Oklch | undefined;
export function toHex(color: Oklch): string;
export function toCss(color: Oklch): string;
export function contrast(a: Oklch, b: Oklch): number;
export function mix(a: Oklch, share: number, b: Oklch): Oklch;
export const inkTurn: number;
export const schemes: Record<Scheme, { surface: Oklch; bg: Oklch }>;
export function derive(accent: Oklch, scheme: Scheme): { contrast: Oklch; hover: Oklch };
export function judge(accent: Oklch, scheme: Scheme, text?: Oklch): { text: number; mark: number };
export const needs: { text: number; mark: number };
export function accentFor(seed: Oklch): Record<Scheme, Oklch>;
