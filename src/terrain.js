export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export function smooth(a, b, x) {
  const f = clamp((x - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
