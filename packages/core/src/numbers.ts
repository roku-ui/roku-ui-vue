// What <RNumberField> and <RSlider> share about a step.

/** How many decimals a step has, and so a value stepped by it keeps: 2 for 0.05, 7 for 1e-7. */
export function stepDecimals(step: number): number {
  const text = String(step);
  const exponent = text.match(/e-(\d+)$/);
  return exponent ? Number(exponent[1]) : (text.split(".")[1]?.length ?? 0);
}
